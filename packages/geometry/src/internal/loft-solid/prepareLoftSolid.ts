import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometryPchip64 } from "../../geometry/curve/AutoMovieGeometryPchip64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ICubicKnotWeights } from "./ICubicKnotWeights";
import type { ICubicKnots } from "./ICubicKnots";
import type { ILoftSolid } from "./ILoftSolid";
import type { ILoftSolidSketch } from "./ILoftSolidSketch";
import { buildTriangleHierarchy } from "./buildTriangleHierarchy";
import { crossLoftOutline } from "./crossLoftOutline";
import { divideLoftIntervals } from "./divideLoftIntervals";
import { listOppositeLoftPoints } from "./listOppositeLoftPoints";
import { measureLoftOutline } from "./measureLoftOutline";
import { prepareCubicKnots } from "./prepareCubicKnots";
import { prepareLoftNodeSlabs } from "./prepareLoftNodeSlabs";
import { prepareLoftTriangleCoeffs } from "./prepareLoftTriangleCoeffs";
import { sumTriangleDipoles } from "./sumTriangleDipoles";

/**
 * Loft closed sketches into a closed solid.
 *
 * A periodic cubic closes every sketch and a cubic runs through the sketches, which
 * leaves off and begins anew at the turns of a line.
 * At an end the curve of one side runs over the tip point into the curve of the
 * opposite side, half the length of the sketch round, so the end is round.
 * Without ends the sketches close into a ring. The sketches of a ring may share
 * points, about which it then turns.
 */
export function prepareLoftSolid(sketch: ILoftSolidSketch): ILoftSolid {
  const { rows, corners = [], start, end } = sketch;
  const n: number = rows.length;
  const m: number = rows[0]!.length;
  const tips: readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple] | null = start && end
    ? [start, end]
    : null;
  const spill: number = tips ? Math.min(3, n) : 0;
  const sequence: { row: number; turned: boolean }[] = [
    ...Array.from({ length: spill }, (_, i) => ({ row: spill - 1 - i, turned: true })),
    ...Array.from({ length: tips ? n + 2 : n }, (_, i) => ({ row: tips ? i - 1 : i, turned: false })),
    ...Array.from({ length: spill }, (_, i) => ({ row: n - 1 - i, turned: true })),
  ];
  // Places opposite the points of the sketches that the curves over the tips run into.
  const across: ReturnType<typeof listOppositeLoftPoints>[] = rows.map((row, r) =>
    r < spill || r >= n - spill ? listOppositeLoftPoints(row, corners) : []);
  const point = (e: number, j: number): AutoMovieVector3Tuple => {
    const { row, turned } = sequence[e % sequence.length]!;
    if (tips && row < 0) return tips[0];
    if (tips && row >= n) return tips[1];
    return turned ? across[row]![j % m]!.place : rows[row]![j % m]!;
  };
  const gap = (a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number =>
    hypotBinary64(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

  // Knots through the sketches follow the mean chords. Around, every sketch
  // keeps the knots of its own chords, so wide steps in one sketch do not bend
  // the others. The mean chords count the common places.
  const stations: number[] = [0];
  for (let e = 1; e < sequence.length + (tips ? 0 : 1); ++e) {
    let mean: number = 0;
    for (let j = 0; j < m; ++j) mean += gap(point(e - 1, j), point(e, j)) / m;
    stations.push(stations[e - 1]! + mean);
  }
  const phases: number[] = [0];
  for (let j = 0; j < m; ++j) {
    let mean: number = 0;
    for (const row of rows) mean += gap(row[j]!, row[(j + 1) % m]!) / n;
    phases.push(phases[j]! + mean);
  }

  // Points whose lines turn at the same places of the sequence share their curves.
  const lines: { readonly turns: readonly number[]; readonly cubic: ICubicKnots }[] = [];
  /** The curve along the loft through each point of the sketches, by its number in `lines`. */
  const owned: readonly number[] = rows[0]!.map((_, j) => {
    const turns: readonly number[] = sequence.flatMap(({ row, turned }, e) => sketch.turns?.some((turn) =>
      turn.row === row && turn.points.includes(turned ? across[row]![j]!.nearest : j)) ? [e] : []);
    const known: number = lines.findIndex((line) => line.turns.join() === turns.join());
    if (known >= 0) return known;
    return lines.push({ turns, cubic: tips
      ? prepareCubicKnots(stations, undefined, [], turns)
      : prepareCubicKnots(stations.slice(0, n), stations[n]!, [], turns) }) - 1;
  });
  /** The curve round each sketch, or null where its points meet in one place. */
  const round: ({ readonly lengths: number[]; readonly cubic: ICubicKnots } | null)[] = rows.map((row) => {
    const lengths: number[] = measureLoftOutline(row);
    return lengths[m] === 0 ? null
      : { lengths, cubic: prepareCubicKnots(lengths.slice(0, m), lengths[m]!, corners) };
  });
  const parts: ReturnType<typeof divideLoftIntervals> = divideLoftIntervals({
    detail: sketch.detail, rows, sequence, point, stations, along: (j) => lines[owned[j]!]!.cubic, round,
  });
  const spread = (
    from: number, to: number, counts: readonly number[], breaks: readonly number[] = [],
  ): [number, number][] => {
    const out: [number, number][] = [];
    for (let i = from; i < to; ++i) {
      for (let k = 0; k < counts[i]!; ++k) out.push([i, k / counts[i]!]);
      // Both sides of a corner or a turn have their own normal there.
      if (breaks.includes((i + 1) % to)) out.push([i, 1]);
    }
    return out;
  };
  const bent: readonly number[] = lines.flatMap(({ turns }) => turns);
  const us: [number, number][] = tips
    ? spread(spill, spill + n + 1, parts.stations, bent).slice(1)
    : spread(0, n, parts.stations, bent);
  const vs: [number, number][] = spread(0, m, parts.phases, corners);
  const along: readonly ICubicKnotWeights[] = lines.map(({ cubic }) => cubic.weigh(us));

  const wide: number = vs.length;
  /** Places on one sketch and their slopes against the common phase. */
  const outline = (
    e: number,
  ): { places: Float64Array; slopes: Float64Array } => {
    const places: Float64Array = new Float64Array(3 * wide);
    const slopes: Float64Array = new Float64Array(3 * wide);
    const { row: station, turned } = sequence[e]!;
    const row: readonly AutoMovieVector3Tuple[] = rows[station] ?? [point(e, 0)];
    const curve = round[station];
    // An end is a single point, and points may meet.
    if (!curve) {
      for (let c = 0; c < wide; ++c) places.set(row[0]!, 3 * c);
      return { places, slopes };
    }
    const own: number[] = curve.lengths;
    const turns = (knots: readonly number[]): number[] =>
      Array.from(
        { length: m + 5 },
        (_, k) => knots[(k - 2 + m) % m]! + knots[m]! * Math.floor((k - 2) / m),
      );
    const passage: AutoMovieGeometryPchip64 = new AutoMovieGeometryPchip64(
      turns(phases),
      turns(own),
    );
    const rates: number[] = [];
    const { value, slope } = curve.cubic.weigh(
      vs.map(([j, share]): [number, number] => {
        const phase: number = phases[j]! + share * (phases[j + 1]! - phases[j]!);
        rates.push(passage.at(phase, true));
        const reached: number = (passage.at(phase) - own[j]!) / (own[j + 1]! - own[j]!);
        const at: [number, number] = [j, Math.min(1, Math.max(0, reached))];
        return turned ? crossLoftOutline(own, at) : at;
      }),
    );
    // All samples use the same control points in the same order.
    const points: Float64Array = new Float64Array(3 * m);
    for (let j: number = 0; j < m; ++j) points.set(row[j]!, 3 * j);
    for (let c: number = 0; c < wide; ++c) {
      const weights: Float64Array = value[c]!;
      const derivatives: Float64Array = slope[c]!;
      const rate: number = rates[c]!;
      let x: number = 0, y: number = 0, z: number = 0;
      let dx: number = 0, dy: number = 0, dz: number = 0;
      for (let j: number = 0; j < m; ++j) {
        const w: number = weights[j]!;
        const d: number = rate * derivatives[j]!;
        const px: number = points[3 * j]!;
        const py: number = points[3 * j + 1]!;
        const pz: number = points[3 * j + 2]!;
        x += w * px;
        y += w * py;
        z += w * pz;
        dx += d * px;
        dy += d * py;
        dz += d * pz;
      }
      places[3 * c] = x;
      places[3 * c + 1] = y;
      places[3 * c + 2] = z;
      slopes[3 * c] = dx;
      slopes[3 * c + 1] = dy;
      slopes[3 * c + 2] = dz;
    }
    return { places, slopes };
  };
  const outlines: ReturnType<typeof outline>[] = sequence.map((_, e) =>
    outline(e),
  );
  const first: number = tips ? 1 : 0;
  const count: number = us.length * wide + 2 * first;
  const positions: Float64Array = new Float64Array(3 * count);
  const normals: Float64Array = new Float64Array(3 * count);
  const charts: Float64Array = new Float64Array(2 * count);
  if (tips) {
    positions.set(tips[0], 0);
    positions.set(tips[1], 3 * (count - 1));
    charts.set([-1, 0], 0);
    charts.set([n, 0], 2 * (count - 1));
  }
  for (let r = 0; r < us.length; ++r) {
    const station: number = sequence[us[r]![0]]!.row + us[r]![1];
    // Along the ring, then around it, summed over the sketches, on the curves of each point.
    const rings = along.map(({ value, slope }) => {
      const ring: Float64Array = new Float64Array(3 * wide);
      const pu: Float64Array = new Float64Array(3 * wide);
      const pv: Float64Array = new Float64Array(3 * wide);
      outlines.forEach(({ places, slopes }, e) => {
        const w: number = value[r]![e]!;
        const d: number = slope[r]![e]!;
        if (w === 0 && d === 0) return;
        for (let i = 0; i < ring.length; ++i) {
          ring[i]! += w * places[i]!;
          pu[i]! += d * places[i]!;
          pv[i]! += w * slopes[i]!;
        }
      });
      return { ring, pu, pv };
    });
    const { ring, pu, pv } = rings[0]!;
    if (rings.length > 1) for (let c = 0; c < wide; ++c) {
      const [j, share]: [number, number] = vs[c]!;
      const [one, other] = [rings[owned[j]!]!, rings[owned[(j + 1) % m]!]!];
      // Between two points the skin passes from the curves of one to those of the other, level at both.
      const passed: number = share * share * (3 - 2 * share);
      const rate: number = one === other ? 0 : 6 * share * (1 - share) / (phases[j + 1]! - phases[j]!);
      for (let i = 3 * c; i < 3 * c + 3; ++i) {
        const lead: number = other.ring[i]! - one.ring[i]!;
        const [at, u, v] = [
          one.ring[i]! + passed * lead,
          one.pu[i]! + passed * (other.pu[i]! - one.pu[i]!),
          one.pv[i]! + passed * (other.pv[i]! - one.pv[i]!) + rate * lead,
        ];
        ring[i] = at;
        pu[i] = u;
        pv[i] = v;
      }
    }
    positions.set(ring, 3 * (first + r * wide));
    for (let c = 0; c < wide; ++c) {
      const id: number = first + r * wide + c;
      const [j, share]: [number, number] = vs[c]!;
      charts[2 * id] = station;
      charts[2 * id +
        1] =
        (phases[j]! +
        share * (phases[j +
        1]! -
        phases[j]!)) / phases[m]!;
      const o: number = 3 * c;
      const nx: number = pv[o + 1]! * pu[o + 2]! - pv[o + 2]! * pu[o + 1]!;
      const ny: number = pv[o + 2]! * pu[o]! - pv[o]! * pu[o + 2]!;
      const nz: number = pv[o]! * pu[o + 1]! - pv[o + 1]! * pu[o]!;
      const size: number = hypotBinary64(nx, ny, nz) || 1;
      normals[3 * id] = nx / size;
      normals[3 * id + 1] = ny / size;
      normals[3 * id + 2] = nz / size;
    }
  }

  // Where all sketches of a ring share a point, the surface has no direction
  // along the ring. Its normal there is the mean of those round it.
  if (!tips) {
    const shared: boolean[] = vs.map(([j, share]) => {
      const meets = (k: number): boolean =>
        rows.every((row) => gap(row[k % m]!, rows[0]![k % m]!) === 0);
      return (share === 1 || meets(j)) && (share === 0 || meets(j + 1));
    });
    shared.forEach((pole, c) => {
      if (!pole) return;
      const corner: number = (vs[c]![0] + vs[c]![1]) % m;
      const sum: number[] = [0, 0, 0];
      for (const side of [-1, 1]) {
        const beside: number = (c + side + wide) % wide;
        // The other side of a corner has its own normal.
        if (corners.includes(corner) && (side === 1) === (vs[c]![1] === 1))
          continue;
        if (!shared[beside]) for (let r = 0; r < us.length; ++r)
          for (let a = 0; a < 3; ++a)
            sum[a]! += normals[3 * (r * wide + beside) + a]!;
      }
      const size: number = hypotBinary64(sum[0]!, sum[1]!, sum[2]!) || 1;
      for (let r = 0; r < us.length; ++r) {
        normals.set(sum.map((x) => x / size), 3 * (r * wide + c));
        positions.copyWithin(3 * (r * wide + c), 3 * c, 3 * c + 3);
      }
    });
  }

  const triangles: number[] = [];
  /** Points that meet span no triangle. */
  const span = (i0: number, i1: number, i2: number): void => {
    const a: number = 3 * i0;
    const b: number = 3 * i1;
    const c: number = 3 * i2;
    if (
      (positions[a] === positions[b] &&
        positions[a + 1] === positions[b + 1] &&
        positions[a + 2] === positions[b + 2]) ||
      (positions[b] === positions[c] &&
        positions[b + 1] === positions[c + 1] &&
        positions[b + 2] === positions[c + 2]) ||
      (positions[c] === positions[a] &&
        positions[c + 1] === positions[a + 1] &&
        positions[c + 2] === positions[a + 2])
    )
      return;
    triangles.push(i0, i1, i2);
  };
  const at = (r: number, c: number): number => first +
    (r %
    us.length) * wide +
    c % wide;
  if (tips) for (
    const [tip, ring] of
    [[0, 0], [count - 1, us.length - 1]] as const
  ) {
    const sum: number[] = [0, 0, 0];
    for (let c = 0; c < wide; ++c)
      for (let a = 0; a < 3; ++a)
      sum[a]! += normals[3 * at(ring, c) +
      a]!;
    const size: number = hypotBinary64(sum[0]!, sum[1]!, sum[2]!) || 1;
    normals.set(
      sum.map((x) => x / size),
      3 * tip,
    );
  }
  for (let c = 0; c < wide; ++c) {
    // Nothing lies between the two sides of a corner or a turn.
    if (vs[c]![1] === 1) continue;
    if (tips) {
      span(0, at(0, c + 1), at(0, c));
      span(count - 1, at(us.length - 1, c), at(us.length - 1, c + 1));
    }
    for (let r = 1; r < us.length + (tips ? 0 : 1); ++r) {
      if (us[r - 1]![1] === 1) continue;
      span(at(r - 1, c), at(r - 1, c + 1), at(r, c + 1));
      span(at(r - 1, c), at(r, c + 1), at(r, c));
    }
  }
  // Sketches may turn either way about their line. Normals point outwards.
  let volume: number = 0;
  for (let k = 0; k < triangles.length; k += 3) {
    const a: number = 3 * triangles[k]!;
    const b: number = 3 * triangles[k + 1]!;
    const c: number = 3 * triangles[k + 2]!;
    volume += positions[a]! * (positions[b +
      1]! * positions[c +
      2]! -
      positions[b +
      2]! * positions[c +
      1]!)
      - positions[a +
        1]! * (positions[b]! * positions[c +
        2]! -
        positions[b +
        2]! * positions[c]!)
      + positions[a +
        2]! * (positions[b]! * positions[c +
        1]! -
        positions[b +
        1]! * positions[c]!);
  }
  if (volume < 0) {
    for (let i = 0; i < normals.length; ++i) normals[i]! *= -1;
    for (let k = 0; k < triangles.length; k += 3) {
      const tmp: number = triangles[k + 1]!;
      triangles[k + 1] = triangles[k + 2]!;
      triangles[k + 2] = tmp;
    }
  }
  // The curved surface stands off a triangle by half the sum, over its edges, of
  // the products of two corner shares with the turn of the normal along that
  // edge. The products of three shares sum to a third at most.
  let rise: number = 0;
  for (let k = 0; k < triangles.length; k += 3)
    for (let i = 0; i < 3; ++i) {
      const a: number = 3 * triangles[k + i]!;
      const b: number = 3 * triangles[k + (i + 1) % 3]!;
      const turn: number =
        (normals[a]! - normals[b]!) * (positions[a]! - positions[b]!) +
        (normals[a + 1]! - normals[b + 1]!) * (positions[a + 1]! - positions[b + 1]!) +
        (normals[a + 2]! - normals[b + 2]!) * (positions[a + 2]! - positions[b + 2]!);
      const absTurn: number = (turn < 0 ? -turn : turn) / 6;
      if (absTurn > rise) rise = absTurn;
    }
  const hierarchy: ReturnType<typeof buildTriangleHierarchy> = buildTriangleHierarchy(
    positions,
    triangles,
  );
  const dipoles: Float64Array = sumTriangleDipoles(
    positions,
    hierarchy.triangles,
    hierarchy.nodes,
  );
  const nodeSlabs: Float64Array | undefined = prepareLoftNodeSlabs(
    positions,
    hierarchy.triangles,
    hierarchy.nodes,
    hierarchy.bounds,
    dipoles,
  );
  return {
    detail: sketch.detail,
    positions,
    normals,
    charts,
    ...(sketch.places && { places: sketch.places }),
    period: tips ? 0 : n,
    rise,
    ...hierarchy,
    dipoles,
    triangleCoeffs: prepareLoftTriangleCoeffs(positions, hierarchy.triangles),
    ...(nodeSlabs !== undefined ? { nodeSlabs } : {}),
  };
}
