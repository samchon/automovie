import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometrySeparationOperations as Separation,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeHull,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ICordCourse } from "./ICordCourse";
import { cordSection } from "./cordSection";

/**
 * Read the centreline of a long part from its convex solids, in the axes in which they are placed.
 *
 * A bar runs from the middle of one end face to the middle of the other. A capsule and a box run
 * along the `+Y` of their solid. The end of a hull is the face that it shares with its neighbour,
 * as the sectors of a ring and the bars of a mitred band do. A hull that shares none runs along its
 * `+Y` where its section there is round, and else between the two faces that lie farthest apart.
 *
 * Where one bar ends beside the begin of the next, as between two turns of a coil, the line goes
 * through the middle of both. It is closed where its last end is its first.
 *
 * @param solids The solids in the order in which they follow each other.
 * @returns `null` where a solid is no bar.
 */
export function cordCourse(
  solids: readonly IAutoMoviePhysicalShape[],
): ICordCourse | null {
  const last: number = solids.length - 1;
  const ends: readonly IShell[] = solids.map(shellOf);
  const shared: readonly (readonly IAutoMovieVector3[])[] = ends.map((shell, index) =>
    index < last || last > 1 ? sharedOf(shell, ends[(index + 1) % ends.length]!) : []);
  const bars: readonly (IBar | null)[] = solids.map((solid, index) =>
    barOf(solid, shared[(index + last) % ends.length]!, shared[index]!));
  const whole: readonly IBar[] = bars.filter((bar) => bar !== null);
  if (whole.length === 0 || whole.length < solids.length) return null;
  const { from } = whole[0]!;
  const { to } = whole[last]!;
  const radius: number = Math.max(...whole.map((bar) => bar.radius));
  const closed: boolean = last > 1 &&
    AutoMovieGeometryVector3.distance(from, to) <= ROUNDING * radius;
  const sides: ICordCourse.ISide[] = [];
  for (const { flat } of whole) {
    if (flat === null) break;
    // The two sides of a band are alike. All bars take the one that goes on from the bar before.
    const before: IAutoMovieVector3 = sides[sides.length - 1]?.out ?? flat.out;
    sides.push(AutoMovieGeometryVector3.dot(before, flat.out) < 0
      ? { ...flat, out: AutoMovieGeometryVector3.scale(flat.out, -1) }
      : flat);
  }
  return {
    corners: [
      ...whole.map((bar, index) => index === 0
        ? bar.from
        : AutoMovieGeometryVector3.mean([whole[index - 1]!.to, bar.from])),
      ...(closed ? [] : [to]),
    ],
    closed,
    radius,
    thinnest: Math.min(...whole.map((bar) => bar.radius)),
    flat: sides.length === whole.length ? sides : null,
  };
}

/** A straight solid with its axis. */
interface IBar {
  readonly from: IAutoMovieVector3;
  readonly to: IAutoMovieVector3;
  readonly radius: number;
  readonly flat: ICordCourse.ISide | null;
}

/** The corners of a hull where it is placed, and none for another solid. */
interface IShell {
  readonly corners: readonly IAutoMovieVector3[];

  /** A length of the size of the solid, metres. */
  readonly size: number;
}

function shellOf(solid: IAutoMoviePhysicalShape): IShell {
  const corners: readonly IAutoMovieVector3[] = solid.kind === "hull"
    ? solid.points.map(AutoMovieGeometryRigidTransform.preparePoint(solid.transform))
    : [];
  return {
    corners,
    size: Math.max(0, ...corners.map((corner) => AutoMovieGeometryVector3.distance(corner, corners[0]!))),
  };
}

/** The corners of the face that two hulls share, or none. */
function sharedOf(one: IShell, other: IShell): readonly IAutoMovieVector3[] {
  const slack: number = ROUNDING * Math.max(one.size, other.size);
  const face: readonly IAutoMovieVector3[] = one.corners.filter((corner) =>
    other.corners.some((near) => AutoMovieGeometryVector3.distance(corner, near) <= slack));
  return face.length < 3 ? [] : face;
}

/**
 * Read a solid that runs from one end to the other, or `null` for another one.
 *
 * @param before The face that it shares with the bar before it, or none.
 * @param after The face that it shares with the bar after it, or none.
 */
function barOf(
  solid: IAutoMoviePhysicalShape,
  before: readonly IAutoMovieVector3[],
  after: readonly IAutoMovieVector3[],
): IBar | null {
  const place = AutoMovieGeometryRigidTransform.preparePoint(solid.transform);
  const bar = (
    half: number,
    radius: number,
    flat: ICordCourse.ISide | null = null,
  ): IBar => ({ from: place({ x: 0, y: -half, z: 0 }), to: place({ x: 0, y: half, z: 0 }), radius, flat });
  switch (solid.kind) {
    case "sphere":
      return null;
    case "capsule":
      return bar(solid.halfLength, solid.radius);
    case "box": {
      const { x, y, z } = solid.halfExtents;
      const ratio: number = Math.max(x, z) / Math.min(x, z);
      return bar(
        y,
        Math.sqrt((4 * x * z) / Math.PI),
        ratio <= 1 + ROUNDING
          ? null
          : {
              out: AutoMovieGeometryQuaternion.rotateVector(
                solid.transform.rotation,
                x > z ? { x: 0, y: 0, z: 1 } : { x: 1, y: 0, z: 0 },
              ),
              thickness: 2 * Math.min(x, z),
              stiffer: ratio ** 2,
            },
      );
    }
    case "hull": {
      const { corners, size }: IShell = shellOf(solid);
      const rest = (face: readonly IAutoMovieVector3[]): readonly IAutoMovieVector3[] =>
        corners.filter((corner) =>
          face.every((other) => AutoMovieGeometryVector3.distance(corner, other) > ROUNDING * size));
      if (before.length > 0) return between(before, after.length > 0 ? after : rest(before));
      if (after.length > 0) return between(rest(after), after);
      const heights: readonly number[] = solid.points.map(({ y }) => y);
      const at = (end: number): readonly IAutoMovieVector3[] =>
        corners.filter((_, index) => Math.abs(heights[index]! - end) <= ROUNDING * size);
      const upright: IBar | null = between(at(Math.min(...heights)), at(Math.max(...heights)));
      return upright?.flat === null ? upright : between(...farthest(solid, corners, size));
    }
  }
}

/** The bar between two end faces, or `null` where one of them is no face. */
function between(
  first: readonly IAutoMovieVector3[],
  second: readonly IAutoMovieVector3[],
): IBar | null {
  if (first.length < 3 || second.length < 3) return null;
  const from: IAutoMovieVector3 = AutoMovieGeometryVector3.mean(first);
  const to: IAutoMovieVector3 = AutoMovieGeometryVector3.mean(second);
  const section = cordSection(
    first,
    AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.subtract(to, from)),
  );
  return section === null ? null : { from, to, ...section };
}

/** The corners in the two parallel planes that lie farthest apart and each hold a face. */
function farthest(
  solid: IAutoMoviePhysicalShapeHull,
  corners: readonly IAutoMovieVector3[],
  size: number,
): IEnds {
  const { faces } = Separation.prepareSeparationCore(solid);
  let ends: IEnds = [[], []];
  let most: number = 0;
  for (let face: number = 0; face < faces.length; face += 4) {
    const out: IAutoMovieVector3 = { x: faces[face]!, y: faces[face + 1]!, z: faces[face + 2]! };
    const heights: readonly number[] = corners.map((corner) => AutoMovieGeometryVector3.dot(out, corner));
    const [low, high] = [Math.min(...heights), Math.max(...heights)];
    if (high - low <= most) continue;
    const at = (end: number): readonly IAutoMovieVector3[] =>
      corners.filter((_, index) => Math.abs(heights[index]! - end) <= ROUNDING * size);
    const own: IEnds = [at(low), at(high)];
    if (own.some((one) => one.length < 3)) continue;
    most = high - low;
    ends = own;
  }
  return ends;
}

/** The corners of both end faces of a bar. */
type IEnds = [readonly IAutoMovieVector3[], readonly IAutoMovieVector3[]];

/** The share of a length that counts as rounding. */
const ROUNDING: number = 1e-6;
