import { AutoMovieGeometrySeparationOperations } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanToothPlacement,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_MOUTH_CLOSED } from "../mouth/HUMAN_MOUTH_CLOSED";
import type { IHumanToothCrownSections } from "./IHumanToothCrownSections";
import { humanToothCrownSections } from "./humanToothCrownSections";
import { humanToothLabialAxis } from "./humanToothLabialAxis";

/** Metres by which each crown is grown, and within which the drop is found. */
const MARGIN: number = HUMAN_MOUTH_CLOSED / 1000;

/** Farthest that two grown crowns surely stay apart, with the rounding of their bounds. */
const REACH: number = 2 * MARGIN + 1e-12;

/**
 * Free space required below the nominal occlusion. Each hull uses the
 * crown's width between its contacts on the arch. A crown meets those of its own
 * side.
 * The convex hull can overestimate the space needed between rounded cusps.
 *
 * @param teeth Placed crowns in the nominal bite.
 * @returns Downward translation of the entire lower arch, mm.
 */
export function humanBiteClearance(
  teeth: readonly IAutoMovieHumanToothPlacement[],
): number {
  const rows: Record<"upper" | "lower", IAutoMovieHumanToothPlacement[]> = { upper: [], lower: [] };
  const sides = { upper: 0, lower: 0 };
  const side = (tooth: IAutoMovieHumanToothPlacement): number => tooth.side === "left" ? 1 : 2;
  for (const tooth of teeth) {
    if (tooth.crown.missing) continue;
    rows[tooth.jaw].push(tooth);
    sides[tooth.jaw] |= side(tooth);
  }
  function row(jaw: "upper" | "lower", opposing: number): ICrown[] {
    const crowns: ICrown[] = [];
    for (const tooth of rows[jaw]) {
      if ((opposing & side(tooth)) !== 0) crowns.push(bound(tooth));
      else humanToothLabialAxis(tooth.axis, tooth.out);
    }
    return crowns;
  }
  const lower: ICrown[] = row("lower", sides.upper);
  const pairs: readonly IPair[] = row("upper", sides.lower)
    .flatMap((a) => lower.filter((b) => meetsBeside(a, b)).map((b): IPair => ({ a, b, height: b.maxY - a.minY })))
    // The pair that lies deepest in each other settles the drop, and the others are only tested.
    .sort((one, other) => other.height - one.height);
  if (pairs.length === 0) return 0;
  const cores: Map<ICrown, AutoMovieGeometrySeparationOperations.ISeparationCore> = new Map();
  /** The hull of a crown, prepared once a pair asks for it. */
  function solid(crown: ICrown): AutoMovieGeometrySeparationOperations.ISeparationCore {
    let core: AutoMovieGeometrySeparationOperations.ISeparationCore | undefined = cores.get(crown);
    if (!core)
      cores.set(crown, core = AutoMovieGeometrySeparationOperations.prepareSeparationHull(crown.points, MARGIN));
    return core;
  }
  const still: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1);
  const moved: Float64Array = still.slice();
  const found: AutoMovieGeometrySeparationOperations.ISeparation = AutoMovieGeometrySeparationOperations.createSeparation();
  const solvedPairs: { a: ICrown; b: ICrown }[] = [];
  let drop: number = 0;
  for (const { a, b, height } of pairs) {
    if (height - drop + REACH < 0) break;
    if (
      solvedPairs.some(
        (prior): boolean =>
          prior.a.side !== a.side &&
          sameMirroredCrown(prior.a, a) &&
          sameMirroredCrown(prior.b, b),
      )
    )
      continue;
    solvedPairs.push({ a, b });
    if (apart(a, b, drop, found.normal)) continue;
    const [upper, under] = [solid(a), solid(b)];
    const work: AutoMovieGeometrySeparationOperations.ISeparationWorkspace = AutoMovieGeometrySeparationOperations.createSeparationWorkspace(
      [upper, under],
    );
    /** Whether the crowns come closer than this after the lower one has slid down. */
    const meet = (
      slide: number,
      within: number,
      out: AutoMovieGeometrySeparationOperations.ISeparation | null,
    ): boolean => {
      moved[1] = -slide;
      return AutoMovieGeometrySeparationOperations.separateCores(
        upper,
        still,
        0,
        under,
        moved,
        0,
        within,
        work,
        out,
      );
    };
    if (!meet(drop, 0, null)) continue;
    // The Minkowski difference is convex, so the vertical ray leaves it once, no later than where
    // the heights are apart. From there the lower crown may rise until it meets the plane that
    // separates both. Half a margin is left, so each place stays clear.
    let slide: number = height + 4 * MARGIN;
    while (slide - drop > MARGIN) {
      meet(slide, Infinity, found);
      const rise: number = found.normal.y < 0
        ? -found.distance / found.normal.y
        : 0;
      if (rise > MARGIN)
        slide = Math.max(drop + MARGIN / 2, slide - rise + MARGIN / 2);
      else if (!meet(slide - MARGIN, 0, null)) slide -= MARGIN;
      else break;
    }
    drop = slide;
  }
  return drop * 1000;
}

/** A separating plane for the two full crown sketches is also one for
 * their convex hulls. A Gilbert step aims the next plane along the closest
 * point of the segment from the previous direction to the new support.
 * Spend at most a sort's worth of scans before asking for the full hulls.
 * Only a strict gap beyond both margins can discharge a pair. */
function apart(
  a: ICrown, b: ICrown, drop: number, normal: IAutoMovieVector3,
): boolean {
  let x: number = (a.minX + a.maxX - b.minX - b.maxX) / 2;
  let y: number = (a.minY + a.maxY - b.minY - b.maxY) / 2 + drop;
  let z: number = (a.minZ + a.maxZ - b.minZ - b.maxZ) / 2;
  const size: number = a.points.length + b.points.length;
  // A three-component dot product has five rounded operations. Allow
  // for both projections, their subtraction and the last comparison.
  const reach: number = REACH + 32 * Number.EPSILON * Math.max(
    Math.abs(a.minX), Math.abs(a.maxX), Math.abs(a.minY), Math.abs(a.maxY),
    Math.abs(a.minZ), Math.abs(a.maxZ), Math.abs(b.minX), Math.abs(b.maxX),
    Math.abs(b.minY), Math.abs(b.maxY), Math.abs(b.minZ), Math.abs(b.maxZ), drop,
  );
  // The contact that set the drop often has a counterpart across the
  // arch. Reflect its plane, reversing the normal to point up from the
  // lower crown. Check both actual outlines even on an asymmetric bite.
  if (drop > 0 && normal.y < 0) {
    const nx = -normal.x, ny = -normal.y, nz = normal.z;
    const upper = crownSupport(a.points, -nx, -ny, -nz);
    const lower = crownSupport(b.points, nx, ny, nz);
    const gap = nx * (upper.x - lower.x) + ny * (upper.y - lower.y + drop) +
      nz * (upper.z - lower.z);
    if (gap > reach * Math.sqrt(nx * nx + ny * ny + nz * nz)) return true;
  }
  for (let span = 1; span < size; span *= 2) {
    const scale: number = x * x + y * y + z * z;
    if (!(scale > 0)) return false;
    const upper = crownSupport(a.points, -x, -y, -z);
    const lower = crownSupport(b.points, x, y, z);
    const dx = upper.x - lower.x;
    const dy = upper.y - lower.y + drop;
    const dz = upper.z - lower.z;
    const projection = x * dx + y * dy + z * dz;
    if (projection > reach * Math.sqrt(scale)) return true;
    const sx = x - dx;
    const sy = y - dy;
    const sz = z - dz;
    const length = sx * sx + sy * sy + sz * sz;
    if (!(scale > projection && length > 0)) return false;
    const share = Math.min(1, (scale - projection) / length);
    x -= share * sx;
    y -= share * sy;
    z -= share * sz;
  }
  return false;
}

/** First crown sample farthest along a trial normal. */
function crownSupport(
  points: readonly IAutoMovieVector3[], x: number, y: number, z: number,
): IAutoMovieVector3 {
  let best: IAutoMovieVector3 = points[0]!;
  let high = -Infinity;
  for (const point of points) {
    const value = point.x * x + point.y * y + point.z * z;
    if (value > high) {
      high = value;
      best = point;
    }
  }
  return best;
}

/** Two crowns of one side, by how far the lower one reaches above the edge of the upper one. */
interface IPair {
  readonly a: ICrown;
  readonly b: ICrown;
  readonly height: number;
}

/** Whether two crowns of one side can meet when one of them moves up or down. */
function meetsBeside(a: ICrown, b: ICrown): boolean {
  return a.side === b.side &&
    a.maxX + REACH >= b.minX && b.maxX + REACH >= a.minX &&
    a.maxZ + REACH >= b.minZ && b.maxZ + REACH >= a.minZ;
}

interface ICrown {
  readonly side: IAutoMovieHumanToothPlacement["side"];
  readonly points: readonly IAutoMovieVector3[];
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
  readonly minZ: number;
  readonly maxZ: number;
}

/** Bound the crown by the readings of its sketches and its tip, in metres. */
function bound(tooth: IAutoMovieHumanToothPlacement): ICrown {
  const crown: IHumanToothCrownSections = humanToothCrownSections(tooth);
  const points: IAutoMovieVector3[] = [];
  let minX: number = Infinity;
  let maxX: number = -Infinity;
  let minY: number = Infinity;
  let maxY: number = -Infinity;
  let minZ: number = Infinity;
  let maxZ: number = -Infinity;
  function append(place: AutoMovieVector3Tuple): void {
    const [x, y, z] = [place[0] / 1000, place[1] / 1000, place[2] / 1000];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
    points.push({ x, y, z });
  }
  append(crown.tip);
  for (const { above, outline } of crown.rows)
    for (let i: number = 0; i < outline.length; ++i)
      append(crown.at(above, outline[i]!));
  return { side: tooth.side, points, minX, maxX, minY, maxY, minZ, maxZ };
}

/** Whether two crowns on opposite sides are exact sagittal reflections `(x, y, -z)`. */
function sameMirroredCrown(a: ICrown, b: ICrown): boolean {
  if (a.points.length !== b.points.length) return false;
  if (
    Math.abs(a.minX - b.minX) > 1e-9 ||
    Math.abs(a.maxX - b.maxX) > 1e-9 ||
    Math.abs(a.minY - b.minY) > 1e-9 ||
    Math.abs(a.maxY - b.maxY) > 1e-9 ||
    Math.abs(a.minZ + b.maxZ) > 1e-9 ||
    Math.abs(a.maxZ + b.minZ) > 1e-9
  )
    return false;
  for (let i: number = 0; i < a.points.length; ++i) {
    const pa = a.points[i]!;
    const pb = b.points[i]!;
    if (
      Math.abs(pa.x - pb.x) > 1e-9 ||
      Math.abs(pa.y - pb.y) > 1e-9 ||
      Math.abs(pa.z + pb.z) > 1e-9
    )
      return false;
  }
  return true;
}
