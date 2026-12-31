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
  // Every intermediate of the direct sum is bounded by 6 M^3 per triangle,
  // with M the largest coordinate magnitude. When twice that total overflows,
  // this code's own sum could overflow, so the exact recomputation runs.
  if (12 * largest * largest * largest * (indices.length / 3) === Infinity)
    return exactSignedVolume(positions, indices);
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
  return sixVolume / 6;
}
