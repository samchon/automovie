/**
 * Twice the signed area of a triangle along the sum of its vertex normals.
 * A quad has the wider of the two margins that its diagonals give, each
 * limited by the smaller of the two triangles.
 */
export function loftFaceMargin(
  positions: ArrayLike<number>, normals: ArrayLike<number>, face: readonly number[],
): number {
  const [a, b, c, d] = face as readonly [number, number, number, number?];
  const first: number = triangle(a, b, c);
  if (d === undefined) return first;
  return Math.max(
    Math.min(first, triangle(a, c, d)),
    Math.min(triangle(b, c, d), triangle(b, d, a)),
  );

  function triangle(one: number, two: number, three: number): number {
    const [i, j, k] = [3 * one, 3 * two, 3 * three];
    const ux: number = positions[j]! - positions[i]!;
    const uy: number = positions[j + 1]! - positions[i + 1]!;
    const uz: number = positions[j + 2]! - positions[i + 2]!;
    const vx: number = positions[k]! - positions[i]!;
    const vy: number = positions[k + 1]! - positions[i + 1]!;
    const vz: number = positions[k + 2]! - positions[i + 2]!;
    return (uy * vz - uz * vy) * (normals[i]! + normals[j]! + normals[k]!)
      + (uz * vx -
        ux * vz) * (normals[i +
        1]! +
        normals[j +
        1]! +
        normals[k +
        1]!)
      + (ux * vy -
        uy * vx) * (normals[i +
        2]! +
        normals[j +
        2]! +
        normals[k +
        2]!);
  }
}
