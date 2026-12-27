import { AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";

/**
 * Weigh how far every vertex of an ear's surface belongs to the free ear.
 *
 * An ear's surface also holds the skin of the head round its root, and the
 * cheek before it. The free ear is what lies farther from the border of that
 * surface. The weight therefore rises from none at a third of the farthest
 * vertex's distance to full at two thirds, so it follows an ear of any size and
 * leaves no edge where the surface ends.
 *
 * ESTIMATE: both thirds.
 *
 * @param positions Rest places.
 * @param indices Triangles, whose vertices the ear shares with the head.
 * @param ear One for each vertex of an ear.
 * @returns Weight per vertex, zero off the ears.
 */
export function weighHumanEars(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  ear: Uint8Array,
): Float32Array {
  const border: Set<number> = new Set();
  for (let i: number = 0; i < indices.length; i += 3) {
    const corners: number[] = [indices[i]!, indices[i + 1]!, indices[i + 2]!];
    const held: number[] = corners.filter((v: number): boolean => ear[v] === 1);
    if (held.length === 3) continue;
    for (const v of held) border.add(v);
  }
  const far: Float32Array = new Float32Array(ear.length);
  let longest: number = 0;
  for (let v: number = 0; v < ear.length; ++v) {
    if (ear[v] !== 1) continue;
    let square: number = Infinity;
    for (const b of border) {
      const x: number = positions[3 * v]! - positions[3 * b]!;
      const y: number = positions[3 * v + 1]! - positions[3 * b + 1]!;
      const z: number = positions[3 * v + 2]! - positions[3 * b + 2]!;
      square = Math.min(square, x * x + y * y + z * z);
    }
    const near: number = Math.sqrt(square);
    far[v] = near;
    longest = Math.max(longest, near);
  }
  return far.map((distance: number, v: number): number => {
    if (ear[v] !== 1) return 0;
    // An ear without a border is free as a whole.
    if (longest === Infinity) return 1;
    return longest === 0 ? 0 : AutoMovieGeometryUnitStepOperations.smoothstepBetween(1, 2, 3 * distance / longest);
  });
}
