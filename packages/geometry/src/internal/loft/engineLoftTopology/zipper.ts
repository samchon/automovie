import { FULL_TURN } from "./FULL_TURN";
import type { IRingVertex } from "./IRingVertex";
import { ascending } from "./ascending";

/**
 * Stitch two rings into triangles by advancing whichever has the lesser phase.
 */
export function zipper(
  indices: number[],
  lower: readonly number[],
  lowerPhases: readonly number[],
  upper: readonly number[],
  upperPhases: readonly number[],
): void {
  const lowerRing: IRingVertex[] = ascending(lower, lowerPhases);
  const upperRing: IRingVertex[] = ascending(upper, upperPhases);
  const lowerCount: number = lowerRing.length;
  const upperCount: number = upperRing.length;

  // Sentinels one period later close the cycle without index arithmetic.
  const firstLower: IRingVertex = lowerRing[0]!;
  const firstUpper: IRingVertex = upperRing[0]!;
  lowerRing.push({
    index: firstLower.index,
    phase: firstLower.phase + FULL_TURN,
  });
  upperRing.push({
    index: firstUpper.index,
    phase: firstUpper.phase + FULL_TURN,
  });

  let lowerIndex: number = 0;
  let upperIndex: number = 0;
  while (lowerIndex < lowerCount || upperIndex < upperCount) {
    if (
      upperIndex >= upperCount ||
      (lowerIndex < lowerCount &&
        lowerRing[lowerIndex + 1]!.phase <= upperRing[upperIndex + 1]!.phase)
    ) {
      indices.push(
        lowerRing[lowerIndex]!.index,
        upperRing[upperIndex]!.index,
        lowerRing[lowerIndex + 1]!.index,
      );
      lowerIndex++;
    } else {
      indices.push(
        lowerRing[lowerIndex]!.index,
        upperRing[upperIndex]!.index,
        upperRing[upperIndex + 1]!.index,
      );
      upperIndex++;
    }
  }
}
