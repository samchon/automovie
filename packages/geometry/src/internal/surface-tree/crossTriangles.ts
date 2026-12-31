import { orient2d } from "../binary64/orient2d";
import { orient3d } from "../binary64/orient3d";
import { prepareCrossingShare } from "./prepareCrossingShare";

/**
 * Where the edges of two triangles go through the other one.
 *
 * An end in the plane counts as one before it, on the side to which the normal points, so
 * a segment that ends on a surface goes through it from exactly one side. One that meets an
 * edge or a corner goes through each triangle there. So nothing slips between two triangles,
 * and a surface that is cut along all segments that go through it falls apart into pieces
 * of which none changes the side. A segment in the plane goes through nothing. Every sign is
 * exact, so the size of the triangles and their distance from the origin do not matter.
 *
 * Each corner is asked once for its side of the other plane, which its two edges share. Where
 * all corners of a triangle lie off that plane on one side, or both triangles lie in one plane,
 * nothing else is asked, so faces that rest on each other cost three signs for each pair.
 *
 * A share is the exact one rounded once, however flat the edge meets the plane. The size that
 * comes with a sign serves the sign alone and measures nothing. Whole numbers are worked on only
 * for an edge that goes through with both ends off the plane, and without `out` for none.
 *
 * @reference C. Ericson, "Real-Time Collision Detection", 2005, section 5.3.6, a segment
 *   against a triangle by scalar triple products
 * @reference T. Möller, "A Fast Triangle-Triangle Intersection Test", Journal of Graphics
 *   Tools, 1997, the corners against the other plane first
 *
 * @param one Flat XYZ triples, the corners of the first triangle from `at` on.
 * @param other The same of the second one from `bt` on.
 * @param out Takes two numbers for each of the three edges of the first triangle, from each
 *   corner to the next one, and then for those of the second one: the share of the way at which
 *   it goes through, or -1 where it does not, and 1 where it comes out in front, -1 where it
 *   goes in behind, or 0. Without it no share is worked out, and the first edge that goes
 *   through ends the question.
 * @returns Whether any of them goes through.
 */
export function crossTriangles(
  one: ArrayLike<number>,
  at: number,
  other: ArrayLike<number>,
  bt: number,
  out?: Float64Array,
): boolean {
  if (out !== undefined)
    for (let edge: number = 0; edge < 6; ++edge) {
      out[2 * edge] = -1;
      out[2 * edge + 1] = 0;
    }
  const a: number = sideOf(other, bt, one, at);
  const b: number = sideOf(other, bt, one, at + 3);
  const c: number = sideOf(other, bt, one, at + 6);
  if (areStrictlyAlike(a, b, c)) return false;
  // All corners in the plane of a triangle with an area leave the two in one plane.
  if (a === 0 && b === 0 && c === 0 && hasArea(other, bt)) return false;
  const d: number = sideOf(one, at, other, bt);
  const e: number = sideOf(one, at, other, bt + 3);
  const f: number = sideOf(one, at, other, bt + 6);
  if (areStrictlyAlike(d, e, f)) return false;
  let any: boolean = false;
  let shareOf: ReturnType<typeof prepareCrossingShare> | undefined;
  /** Note an edge that goes through, and tell whether that answers the whole question. */
  function pass(edge: number, start: number, end: number): boolean {
    if (start > 0 === end > 0) return false;
    const second: boolean = edge > 2;
    const points: ArrayLike<number> = second ? other : one;
    const from: number = (second ? bt : at) + 3 * (edge % 3);
    const to: number = (second ? bt : at) + 3 * ((edge + 1) % 3);
    if (!goesBetween(points, from, to, second ? one : other, second ? at : bt)) return false;
    if (out === undefined) return true;
    // An end in the plane is the place itself.
    if (start === 0) out[2 * edge] = 0;
    else if (end === 0) out[2 * edge] = 1;
    else out[2 * edge] = (shareOf ??= prepareCrossingShare(one, at, other, bt))(edge);
    out[2 * edge + 1] = start > 0 ? 1 : -1;
    any = true;
    return false;
  }
  if (
    pass(0, a, b) || pass(1, b, c) || pass(2, c, a) ||
    pass(3, d, e) || pass(4, e, f) || pass(5, f, d)
  )
    return true;
  return any;
}

/** Positive behind the triangle, negative before it, 0 in its plane. */
function sideOf(
  corner: ArrayLike<number>,
  at: number,
  points: ArrayLike<number>,
  p: number,
): number {
  return orient3d(
    corner[at]!,
    corner[at + 1]!,
    corner[at + 2]!,
    corner[at + 3]!,
    corner[at + 4]!,
    corner[at + 5]!,
    corner[at + 6]!,
    corner[at + 7]!,
    corner[at + 8]!,
    points[p]!,
    points[p + 1]!,
    points[p + 2]!,
  );
}

function areStrictlyAlike(a: number, b: number, c: number): boolean {
  return (a > 0 && b > 0 && c > 0) || (a < 0 && b < 0 && c < 0);
}

/** Whether the shadow of a triangle along any axis has an area. */
function hasArea(corner: ArrayLike<number>, at: number): boolean {
  for (let axis: number = 0; axis < 3; ++axis) {
    const u: number = at + axis;
    const v: number = at + ((axis + 1) % 3);
    if (
      orient2d(
        corner[u]!,
        corner[v]!,
        corner[u + 3]!,
        corner[v + 3]!,
        corner[u + 6]!,
        corner[v + 6]!,
      ) !== 0
    )
      return true;
  }
  return false;
}

/**
 * Whether the line through two points that lie on both sides of a plane meets the triangle in
 * it. A segment whose box lies beside that of the triangle meets nothing and asks no sign.
 */
function goesBetween(
  points: ArrayLike<number>,
  from: number,
  to: number,
  corner: ArrayLike<number>,
  at: number,
): boolean {
  for (let axis: number = 0; axis < 3; ++axis) {
    const p: number = points[from + axis]!;
    const q: number = points[to + axis]!;
    const a: number = corner[at + axis]!;
    const b: number = corner[at + axis + 3]!;
    const c: number = corner[at + axis + 6]!;
    if (Math.max(p, q) < Math.min(a, b, c) || Math.min(p, q) > Math.max(a, b, c)) return false;
  }
  function turn(b: number, c: number): number {
    return orient3d(
      points[from]!,
      points[from + 1]!,
      points[from + 2]!,
      points[to]!,
      points[to + 1]!,
      points[to + 2]!,
      corner[b]!,
      corner[b + 1]!,
      corner[b + 2]!,
      corner[c]!,
      corner[c + 1]!,
      corner[c + 2]!,
    );
  }
  const first: number = turn(at + 3, at + 6);
  const second: number = turn(at + 6, at);
  if ((first > 0 && second < 0) || (first < 0 && second > 0)) return false;
  const third: number = turn(at, at + 3);
  return !(
    (third > 0 && (first < 0 || second < 0)) ||
    (third < 0 && (first > 0 || second > 0))
  );
}
