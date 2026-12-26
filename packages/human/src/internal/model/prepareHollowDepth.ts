import { AutoMovieGeometryConvexHullOperations } from "@automovie/geometry";
import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * How far taut cloth stands off a face where it bridges a hollow.
 *
 * Cloth drawn over a body follows the convex hull of the skin it rests on. A
 * face in a hollow lies inside that hull, and its depth is the way along its
 * normal to the hull. A face on a bulge or a flat has none. The rule reads only
 * points, so it holds for any body in any pose and at any size.
 *
 * Own: the hull is built from the points that lie farthest out in evenly spread
 * directions. A point passed over leaves the hull smaller, never larger, by at
 * most the sagitta of half the angle between two directions, 0.2 % of the
 * radius.
 *
 * @param points `XYZ` of the skin on which the cloth rests.
 * @returns Depth of a face of nine coordinates, in the unit of the points.
 */
export function prepareHollowDepth(
  points: ArrayLike<number>,
): (face: readonly number[]) => number {
  const support: IAutoMovieVector3[] = [];
  let reach: number = 0;
  for (const at of outermost(points)) {
    const point: IAutoMovieVector3 = {
      x: points[at]!,
      y: points[at + 1]!,
      z: points[at + 2]!,
    };
    support.push(point);
    reach = Math.max(
      reach,
      Math.abs(point.x),
      Math.abs(point.y),
      Math.abs(point.z),
    );
  }
  const faces: readonly IAutoMoviePhysicalHullFaces.IFace[] =
    support.length < 4
      ? []
      : AutoMovieGeometryConvexHullOperations.buildPhysicalHullFaces(
          support,
          false,
        ).faces;
  // Corners of a flat side stand off its plane by the rounding of coordinates.
  const rounding: number = 16 * Number.EPSILON * reach;
  function exit(
    x: number,
    y: number,
    z: number,
    normal: readonly number[],
  ): number {
    let depth: number = Infinity;
    for (const { normal: out, offset } of faces) {
      const margin: number = offset - (out.x * x + out.y * y + out.z * z);
      if (margin <= rounding) return 0;
      const speed: number =
        out.x * normal[0]! + out.y * normal[1]! + out.z * normal[2]!;
      if (speed > 0) depth = Math.min(depth, margin / speed);
    }
    return depth;
  }
  return function hollowDepth(face: readonly number[]): number {
    if (!faces.length) return 0;
    const [a, b, c, d, e, f, g, h, i] = face as Face;
    const x: number = (e - b) * (i - c) - (f - c) * (h - b);
    const y: number = (f - c) * (g - a) - (d - a) * (i - c);
    const z: number = (d - a) * (h - b) - (e - b) * (g - a);
    const length: number = Math.hypot(x, y, z);
    if (!(length > 0)) return 0;
    const normal: number[] = [x / length, y / length, z / length];
    // A large face on a steep wall is deeper at a corner than in its middle.
    return Math.max(
      exit((a + d + g) / 3, (b + e + h) / 3, (c + f + i) / 3, normal),
      exit(a, b, c, normal),
      exit(d, e, f, normal),
      exit(g, h, i, normal),
    );
  };
}

type Face = readonly [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];

/** Directions in which the farthest point is taken. */
const DIRECTIONS: number = 1024;

/** Offsets of the points that a hull needs. */
function outermost(points: ArrayLike<number>): Iterable<number> {
  const found: Set<number> = new Set();
  if (points.length <= 3 * DIRECTIONS) {
    for (let i: number = 0; i < points.length; i += 3) found.add(i);
    return found;
  }
  // The least and the greatest place of each block. Neighbours of a skin mostly follow each other.
  const boxes: Float64Array = new Float64Array(6 * Math.ceil(points.length / BLOCK));
  for (let box: number = 0; box < boxes.length; box += 6)
    for (let axis: number = 0; axis < 3; ++axis) {
      let low: number = Infinity;
      let high: number = -Infinity;
      const first: number = box / 6 * BLOCK;
      for (let i: number = first + axis; i < Math.min(first + BLOCK, points.length); i += 3) {
        low = Math.min(low, points[i]!);
        high = Math.max(high, points[i]!);
      }
      boxes[box + axis] = low;
      boxes[box + axis + 3] = high;
    }
  // Turning by the golden angle at equal steps of height spreads directions
  // evenly over a sphere.
  const turn: number = Math.PI * (3 - Math.sqrt(5));
  let row: number = 0;
  for (let k: number = 0; k < DIRECTIONS; ++k) {
    const up: number = 1 - (2 * k + 1) / DIRECTIONS;
    const flat: number = Math.sqrt(1 - up * up);
    const x: number = flat * Math.cos(k * turn);
    const z: number = flat * Math.sin(k * turn);
    let best: number = points[row]! * x + points[row + 1]! * up + points[row + 2]! * z;
    for (let box: number = 0; box < boxes.length; box += 6) {
      // Rounding keeps the order of sums and products, so no point of the block lies past this corner.
      const most: number =
        boxes[x < 0 ? box : box + 3]! * x + boxes[up < 0 ? box + 1 : box + 4]! * up + boxes[z < 0 ? box + 2 : box + 5]! * z;
      if (most < best) continue;
      const first: number = box / 6 * BLOCK;
      const end: number = Math.min(first + BLOCK, points.length);
      for (let i: number = first; i < end; i += 3) {
        const far: number =
          points[i]! * x + points[i + 1]! * up + points[i + 2]! * z;
        // Of two points equally far out the first one counts.
        if (far > best || (far === best && i < row)) {
          best = far;
          row = i;
        }
      }
    }
    found.add(row);
  }
  return found;
}

/** Coordinates of the 32 points of a block. */
const BLOCK: number = 3 * 32;
