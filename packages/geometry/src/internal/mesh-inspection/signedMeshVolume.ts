import { exactSignedVolume } from "./exactSignedVolume";

/**
 * Sum the signed volume that the faces of a mesh enclose, positive for outward winding.
 *
 * @param largest Largest absolute coordinate of the positions.
 */
export function signedMeshVolume(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  largest: number,
): number {
  // Bound the absolute sum of all six triple products per triangle with
  // a factor of two for rounding. Tiny pair products can underflow before
  // multiplication by a large third coordinate.
  const triangles = indices.length / 3;
  const bound = 12 * largest * largest * largest * triangles;
  if (bound === Infinity) return exactSignedVolume(positions, indices);
  let sixVolume: number = 0;
  for (let index: number = 0; index < indices.length; index += 3) {
    const a: number = indices[index]! * 3;
    const b: number = indices[index + 1]! * 3;
    const c: number = indices[index + 2]! * 3;
    sixVolume +=
      positions[a]! * (positions[b + 1]! * positions[c + 2]! - positions[b + 2]! * positions[c + 1]!) +
      positions[a + 1]! * (positions[b + 2]! * positions[c]! - positions[b]! * positions[c + 2]!) +
      positions[a + 2]! * (positions[b]! * positions[c + 1]! - positions[b + 1]! * positions[c]!);
  }
  // Each term passes through two products, a difference, two additions
  // and at most one sum per face. Include absolute underflow error too.
  const error = bound * ((triangles + 5) * Number.EPSILON) +
    Number.MIN_VALUE * 32 * triangles * Math.max(1, largest);
  return Math.abs(sixVolume) > error
    ? sixVolume / 6
    : exactSignedVolume(positions, indices);
}
