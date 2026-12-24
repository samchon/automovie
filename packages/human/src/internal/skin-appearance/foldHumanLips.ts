import { smoothHumanRelief } from "../skin-relief/smoothHumanRelief";

/**
 * Depth of the fold in which the lips meet, at every vertex of a rest skin.
 *
 * Little light reaches the seam of closed lips, and what comes back is red. The fold is
 * whole at the rim and runs out over some two fifths of a lip's height. On the wet lip
 * behind the rim it stays as whole as the lip's own colour does.
 *
 * @reference Humanoit src/portrait/vermilion.js at ab8ca9cf (MIT), `colourLips` and
 *   `lipField`: `recess`, by the place between the seam and the border.
 *
 * @param coordinates Three surface coordinates per vertex, the owner first.
 * @param positions Flat rest positions, metres.
 * @param rim Vertices where the lips turn into the mouth.
 * @param wet Share of the lip's colour behind the rim, zero before it.
 * @param owners One per owner of the vermilion.
 * @param heights Height of the upper and the lower lip, metres.
 * @returns Share per vertex.
 */
export function foldHumanLips(
  coordinates: ArrayLike<number>,
  positions: ArrayLike<number>,
  rim: readonly number[],
  wet: Float32Array,
  owners: Uint8Array,
  heights: readonly [upper: number, lower: number],
): Float32Array {
  const out: Float32Array = wet.slice();
  const reach: number = 0.38 * Math.max(...heights);
  for (let v: number = 0; v < out.length; ++v) {
    if (wet[v]! > 0 || owners[coordinates[3 * v]!] !== 1) continue;
    let near: number = reach;
    let up: boolean = true;
    for (const r of rim) {
      const distance: number = Math.hypot(
        positions[3 * v]! - positions[3 * r]!,
        positions[3 * v + 1]! - positions[3 * r + 1]!,
        positions[3 * v + 2]! - positions[3 * r + 2]!,
      );
      if (distance >= near) continue;
      near = distance;
      up = positions[3 * v + 1]! > positions[3 * r + 1]!;
    }
    out[v] = near === reach ? 0 : 1 - smoothHumanRelief(0.04, 0.38, near / heights[up ? 0 : 1]);
  }
  return out;
}
