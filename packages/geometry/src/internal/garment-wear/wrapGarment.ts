import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentTopology,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import * as V from "../vectors/vector3";
import type { IGarmentRing } from "./IGarmentRing";
import type { IGarmentStrip } from "./IGarmentStrip";
import { claimGarmentRings } from "./claimGarmentRings";
import { cutGarmentRing } from "./cutGarmentRing";
import { layGarmentRing } from "./layGarmentRing";
import { readGarmentRow } from "./readGarmentRow";
import { readGarmentStrip } from "./readGarmentStrip";
import { spanGarmentStrip } from "./spanGarmentStrip";

/**
 * Lay the pieces of a garment round the parts of its wearer that they name.
 *
 * A piece is told by where it stands flat: its plane says on which side of the part it lies, its
 * height says at which level. Pieces that go round one part come together at their seams. What joins two parts
 * stays open, for the stitches to draw together. A piece that names no part, or that lies
 * across the line of its part, keeps its flat start.
 *
 * The height of the flat cloth is counted along the surface, from the level at which the cloth is held. Only where
 * nothing round a part is held is it counted from the part's curve, about which the pieces are placed.
 *
 * @param rings Every part that the wearer states.
 * @param surfaces The wearer, then the garments below, the innermost first.
 * @param places World `XYZ` triples per draw vertex, the pieces flat. Moved in place.
 * @param shut Pairs of draw vertices at the closures that are shut.
 * @param held Draw vertices that the wearer holds at their level.
 * @param gap Metres that the cloth keeps from what lies below.
 * @returns Whether any piece was actually wrapped.
 * @param apart Metres between two cloths of the garment that lie on each other.
 */
export function wrapGarment(props: {
  topology: Pick<IAutoMovieGarmentTopology, "flat" | "indices" | "panels" | "seams" | "overlays">;
  placements: IAutoMovieGarmentCut["placements"];
  rings: ReadonlyMap<string, IGarmentRing>;
  surfaces: readonly { positions: ArrayLike<number>; indices: ArrayLike<number> }[];
  places: Float64Array;
  shut: readonly (readonly [number, number])[];
  held: ReadonlySet<number>;
  gap: number;
  apart: number;
}): boolean {
  const { topology, placements, rings, surfaces, places, shut, held, gap, apart } = props;
  const { flat, indices, panels } = topology;
  const groups = new Map<string, string[]>();
  const rows = new Map<string, { draws: number[]; faces: number[] }>();
  for (const [id, { around }] of Object.entries(placements)) {
    if (around === undefined) continue;
    const group = groups.get(around);
    if (group) group.push(id);
    else groups.set(around, [id]);
    rows.set(id, { draws: [], faces: [] });
  }
  const names = [...groups.keys()];
  if (!names.length) return false;
  for (let draw: number = 0; draw < flat.length; ++draw)
    rows.get(panels[draw]!)?.draws.push(draw);
  for (let i: number = 0; i < indices.length; i += 3) {
    const first = indices[i]!;
    rows.get(panels[first]!)?.faces.push(
      first,
      indices[i + 1]!,
      indices[i + 2]!,
    );
  }
  let wrapped: boolean = false;
  const { ownerOf, beside } = claimGarmentRings(rings, names);
  const spots: IAutoMovieVector3[] = pointsOf(places);
  const bodies = surfaces.map(({ positions, indices: corners }) => {
    const points: IAutoMovieVector3[] = pointsOf(positions);
    const owners = points.map(ownerOf);
    const faces = names.map((): number[] => []);
    for (let i: number = 0; i + 2 < corners.length; i += 3) {
      const a = corners[i]!, b = corners[i + 1]!, c = corners[i + 2]!;
      const owner = owners[a]!;
      if (owners[b] === owner && owners[c] === owner)
        faces[owner]?.push(a, b, c);
    }
    return { places: points, faces };
  });
  const seams: (readonly [number, number])[] = [
    ...topology.seams.flatMap(({ a, b }) => a.map((draw, i): [number, number] => [draw, b[i]!])),
    ...(topology.overlays ?? []).flatMap(({ above, below }) => above.map((
      draw,
      i,
    ): [number, number] => [draw, below[i]!])),
    ...shut,
  ];
  for (const [owner, name] of names.entries()) {
    const ring: IGarmentRing = rings.get(name)!;
    const read = groups.get(name)!.flatMap((id) => {
      const { layer = 0 } = placements[id]!;
      const { draws, faces } = rows.get(id)!;
      if (!faces.length) return [];
      const a = spots[faces[0]!]!, b = spots[faces[1]!]!, c = spots[faces[2]!]!;
      const normal: IAutoMovieVector3 = V.normalize(
        V.cross(V.subtract(b, a), V.subtract(c, a)),
      );
      const strip = readGarmentStrip(ring, spots, draws, normal);
      return strip ? [{ ...strip, id, layer, faces }] : [];
    });
    if (!read.length) continue;
    let [low, high] = [Infinity, -Infinity];
    // Only the material being wrapped round this part sets its sampling distance.
    let length: number = 0;
    let edges: number = 0;
    for (const { levels, faces } of read) {
      for (const level of levels.values())
        [low, high] = [Math.min(low, level), Math.max(high, level)];
      edges += faces.length;
      for (let k: number = 0; k < faces.length; ++k) {
        const a = flat[faces[k]!]!;
        const b = flat[faces[k % 3 === 2 ? k - 2 : k + 1]!]!;
        length += hypotBinary64(a.x - b.x, a.y - b.y);
      }
    }
    const edge: number = length / edges;
    const count: number = Math.max(
      1,
      Math.ceil((high - low) / Math.max(edge, ring.radius / SECTIONS)),
    );
    const step: number = (high - low) / count;
    const strips: IGarmentStrip[] = read.map(({ faces, ...strip }) => ({
      ...strip,
      ...spanGarmentStrip(strip, faces, (level) => readGarmentRow(level, low, step, count), count + 1),
    }));
    const kept: number[] = read.flatMap(({ levels }) =>
      [...levels].flatMap(([draw, level]) => held.has(draw) ? [level] : []),
    );
    const laid = layGarmentRing({
      ring,
      seat: kept.length
        ? kept.reduce((sum, level) => sum + level, 0) / kept.length
        : 0,
      strips,
      sections: cutGarmentRing(
        ring,
        bodies.map(({ places, faces }) => ({ places, faces: faces[owner]! })),
        Array.from({ length: count + 1 }, (_, i) => low + i * step),
      ),
      low,
      step,
      seams,
      laps: readLaps(strips, shut),
      gap,
      apart,
    });
    const others: readonly IGarmentRing[] = beside[owner]!.map(
      (i) => rings.get(names[i]!)!,
    );
    for (const [draw, point] of laid) {
      const { x, y, z } = others.length
        ? keepBeside(point, ring, others, apart)
        : point;
      wrapped = true;
      places.set([x, y, z], 3 * draw);
    }
  }

  return wrapped;
}

/** Least number of sections along a part for as far as it is thick. The source cuts a trunk so finely. */
const SECTIONS: number = 8;

/** Secant steps towards the border of two parts, after which halving bounds the steps that remain. */
const SECANT_STEPS: number = 16;

function pointsOf(positions: ArrayLike<number>): IAutoMovieVector3[] {
  return Array.from({ length: positions.length / 3 }, (_, i) =>
    ({ x: positions[3 * i]!, y: positions[3 * i + 1]!, z: positions[3 * i + 2]! }));
}

/** Metres of cloth of each layer that lie past its closures. */
function readLaps(
  strips: readonly IGarmentStrip[],
  shut: readonly (readonly [number, number])[],
): Map<number, number> {
  const laps = new Map<number, number>();
  if (!shut.length) return laps;
  const byDraw = new Map<number, IGarmentStrip>();
  for (const strip of strips)
    for (const draw of strip.ways.keys())
      if (!byDraw.has(draw)) byDraw.set(draw, strip);
  const bounds = new Map<IGarmentStrip, readonly [number, number]>();
  const counts = new Map<number, number>();
  /** How far a piece goes on past a closure, to its nearer edge. */
  function past(strip: IGarmentStrip, draw: number): number {
    const way = strip.ways.get(draw)!;
    let span = bounds.get(strip);
    if (!span) {
      let least = way, most = way;
      for (const other of strip.ways.values()) {
        least = Math.min(least, other);
        most = Math.max(most, other);
      }
      span = [least, most];
      bounds.set(strip, span);
    }
    return Math.min(way - span[0], span[1] - way);
  }
  for (const [left, right] of shut) {
    const a = byDraw.get(left), b = byDraw.get(right);
    if (!a || !b || a.layer !== b.layer) continue;
    const lap = past(a, left) + past(b, right);
    laps.set(a.layer, (laps.get(a.layer) ?? 0) + lap);
    counts.set(a.layer, (counts.get(a.layer) ?? 0) + 1);
  }
  for (const [layer, total] of laps)
    laps.set(layer, total / counts.get(layer)!);
  return laps;
}

/**
 * Keep a place of one part on its own side of the border to the parts that share the wearer's surface with it.
 *
 * The cloths of two parts can both reach their border, so each keeps half the distance of two cloths from it,
 * as far as both shares change evenly over that distance. The answer is on the point's own side in any case. It
 * is at most `apart / 64` nearer to the part's line than the place where that margin ends. Where that line itself breaks the margin, the answer is the place on the line.
 */
function keepBeside(
  point: IAutoMovieVector3,
  ring: IGarmentRing,
  others: readonly IGarmentRing[],
  apart: number,
): IAutoMovieVector3 {
  const marginAt = (at: IAutoMovieVector3): number => {
    const mine = readShare(ring, at);
    let least: number = Infinity;
    for (let i: number = 0; i < others.length; ++i) {
      const theirs = readShare(others[i]!, at);
      // The difference of both shares is zero on the border and grows by the length of its slope for each metre from it.
      const m: number =
        theirs.share -
        mine.share -
        (apart / 2) * V.length(V.subtract(theirs.slope, mine.slope));
      if (m < least) least = m;
    }
    return least;
  };
  let gFar: number = marginAt(point);
  if (gFar >= 0) return point;
  const from: IAutoMovieVector3 = ring.frame(
    ring.nearest(point, true).level,
  ).origin;
  const way: IAutoMovieVector3 = V.subtract(point, from);
  const wayLength: number = V.length(way);
  if (wayLength === 0) return from;
  // Derived tolerance: 1/64 of the stated inter-cloth spacing `apart` (scale-invariant).
  const tol: number = apart > 0 ? apart / 64 : wayLength * 1e-6;
  const paramTol: number = tol / wayLength;
  const pad: number = paramTol / 4;
  let near: number = 0;
  let far: number = 1;
  let gNear: number = marginAt(from);
  if (gNear < 0) return from;
  let lastSide: number = 0;
  for (let i: number = 0; far - near > paramTol; ++i) {
    const span: number = far - near;
    const middle: number = near + span / 2;
    // No number lies between the two ends, so the bracket cannot become narrower.
    if (middle <= near || middle >= far) break;
    let probe: number = middle;
    if (i < SECANT_STEPS) {
      probe = near + (gNear / (gNear - gFar)) * span;
      if (probe <= near + pad) probe = Math.min(far - pad, near + paramTol);
      else if (probe >= far - pad) probe = Math.max(near + pad, far - paramTol);
      if (probe <= near || probe >= far) probe = middle;
    }
    const mProbe: number = marginAt(V.addScaled(from, way, probe));
    if (mProbe >= 0) {
      near = probe;
      gNear = mProbe;
      if (lastSide === 1) gFar /= 2;
      lastSide = 1;
    } else {
      far = probe;
      gFar = mProbe;
      if (lastSide === -1) gNear /= 2;
      lastSide = -1;
    }
  }
  return V.addScaled(from, way, near);
}

/** Distance from the middle of a part as a share of its mean radius, and the way in which it grows most. */
function readShare(
  ring: IGarmentRing,
  at: IAutoMovieVector3,
): { share: number; slope: IAutoMovieVector3 } {
  const { distance, level } = ring.nearest(at, true);
  const out: IAutoMovieVector3 = V.subtract(at, ring.frame(level).origin);
  return {
    share: distance / ring.radius,
    slope: V.scale(out, distance > 0 ? 1 / (distance * ring.radius) : 0),
  };
}
