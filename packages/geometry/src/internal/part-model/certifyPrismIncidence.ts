import type { IAutoMoviePhysicalHullFaces, IAutoMovieVector3 } from "@automovie/interface";

import { orient2d } from "../binary64/orient2d";

/** Recognize the two indexed rings of prismCell, including their plane margins. */
export function certifyPrismIncidence(
  points: readonly IAutoMovieVector3[],
  { faces, tolerance }: IAutoMoviePhysicalHullFaces.IHull,
): boolean {
  const n = points.length / 2;
  if (n < 4 || faces.length !== n + 2 || tolerance < 0) return false;
  const low = points[0]!.z;
  const high = points[n]!.z;
  if (high - low <= tolerance || high - low === Infinity) return false;
  const back = faces[0]!;
  const front = faces[1]!;
  if (
    back.loop.length !== n || front.loop.length !== n ||
    back.normal.x !== 0 || back.normal.y !== 0 || back.normal.z !== -1 ||
    front.normal.x !== 0 || front.normal.y !== 0 || front.normal.z !== 1 ||
    back.offset !== -low || front.offset !== high
  ) return false;

  // Strict left turns and a single lexicographic minimum certify one
  // convex circuit. The minimum check rejects stars with multiple turns.
  let minima = 0;
  let size = 0;
  for (let i = 0; i < n; ++i) {
    const a = points[(i + n - 1) % n]!;
    const b = points[i]!;
    const c = points[(i + 1) % n]!;
    const far = points[n + i]!;
    if (
      b.z !== low || far.z !== high || b.x !== far.x || b.y !== far.y ||
      back.loop[n - 1 - i] !== b || front.loop[i] !== far
    ) return false;
    size = Math.max(size, Math.abs(b.x), Math.abs(b.y));
    if (size === Infinity || orient2d(a.x, a.y, b.x, b.y, c.x, c.y) <= 0) return false;
    if (
      (a.x > b.x || (a.x === b.x && a.y > b.y)) &&
      (c.x > b.x || (c.x === b.x && c.y > b.y))
    ) ++minima;
  }
  if (minima !== 1) return false;

  // A linear functional on a convex circuit has a single maximum plateau.
  // If the two endpoints belong and their exterior neighbours are strictly
  // below the cut, every other point is below it too. Leave room on both
  // sides for rounding the two products and the two sums, even at zero.
  for (let i = 0; i < n; ++i) {
    const j = (i + 1) % n;
    const { loop, normal, offset } = faces[i + 2]!;
    if (
      loop.length !== 4 || loop[0] !== points[i] || loop[1] !== points[j] ||
      loop[2] !== points[n + j] || loop[3] !== points[n + i] || normal.z !== 0
    ) return false;
    const magnitude = size * (Math.abs(normal.x) + Math.abs(normal.y)) + Math.abs(offset);
    // The bound on the products below can overflow.
    if (magnitude === Infinity) return false;
    const guard = 16 * (Number.EPSILON * magnitude + Number.MIN_VALUE);
    const a = points[(i + n - 1) % n]!;
    const b = points[i]!;
    const c = points[j]!;
    const d = points[(j + 1) % n]!;
    if (
      normal.x * b.x + normal.y * b.y - offset <= -tolerance + guard ||
      normal.x * c.x + normal.y * c.y - offset <= -tolerance + guard ||
      normal.x * a.x + normal.y * a.y - offset >= -tolerance - guard ||
      normal.x * d.x + normal.y * d.y - offset >= -tolerance - guard
    ) return false;
  }
  return true;
}
