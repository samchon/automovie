import { orient3d } from "../binary64/orient3d";

/**
 * Where a segment goes through a triangle, as a share of the way from its first end to its
 * second one, or -1 where it does not.
 *
 * An end in the plane counts as one before it, on the side to which the normal points, so
 * a segment that ends on a surface goes through it from exactly one side. One that meets an
 * edge or a corner goes through each triangle there. So nothing slips between two triangles,
 * and a surface that is cut along all segments that go through it falls apart into pieces
 * of which none changes the side. A segment in the plane goes through nothing. Every sign is
 * exact, so the size of the triangle and its distance from the origin do not matter.
 *
 * @reference C. Ericson, "Real-Time Collision Detection", 2005, section 5.3.6, a segment
 *   against a triangle by scalar triple products
 *
 * @param points Flat XYZ triples of the ends.
 * @param from Where the first end begins in `points`.
 * @param to Where the second end begins.
 * @param corner Rows of nine, the corners of each triangle.
 * @param at Where the triangle begins in `corner`.
 */
export function crossSegmentTriangle(
  points: ArrayLike<number>,
  from: number,
  to: number,
  corner: ArrayLike<number>,
  at: number,
): number {
  const px: number = points[from]!;
  const py: number = points[from + 1]!;
  const pz: number = points[from + 2]!;
  const qx: number = points[to]!;
  const qy: number = points[to + 1]!;
  const qz: number = points[to + 2]!;
  const ax: number = corner[at]!;
  const ay: number = corner[at + 1]!;
  const az: number = corner[at + 2]!;
  const bx: number = corner[at + 3]!;
  const by: number = corner[at + 4]!;
  const bz: number = corner[at + 5]!;
  const cx: number = corner[at + 6]!;
  const cy: number = corner[at + 7]!;
  const cz: number = corner[at + 8]!;
  // Positive behind the triangle.
  const start: number = orient3d(ax, ay, az, bx, by, bz, cx, cy, cz, px, py, pz);
  const end: number = orient3d(ax, ay, az, bx, by, bz, cx, cy, cz, qx, qy, qz);
  if (start > 0 === end > 0) return -1;
  const first: number = orient3d(px, py, pz, qx, qy, qz, bx, by, bz, cx, cy, cz);
  const second: number = orient3d(px, py, pz, qx, qy, qz, cx, cy, cz, ax, ay, az);
  if ((first > 0 && second < 0) || (first < 0 && second > 0)) return -1;
  const third: number = orient3d(px, py, pz, qx, qy, qz, ax, ay, az, bx, by, bz);
  if (
    (third > 0 && (first < 0 || second < 0)) ||
    (third < 0 && (first > 0 || second > 0))
  )
    return -1;
  return Math.abs(start) / (Math.abs(start) + Math.abs(end));
}
