import type { IGearTie } from "./IGearTie";

/**
 * Bring what several couplings ask of the rates of some coordinates into ties of which none follows from
 * the others.
 *
 * A second bar beside a first one, or two equal cylinders, can ask the same again. Such a row would leave
 * open how the two share a load, and it moves nothing, so it is left out.
 *
 * @param rows One factor for each coordinate in each row. The sum of factors times rates is 0.
 */
export function independentTies(
  rows: readonly Float64Array[],
): readonly IGearTie[] {
  const kept: Float64Array[] = [];
  for (const row of rows) {
    const size: number = lengthOf(row);
    if (size === 0) continue;
    const left: Float64Array = row.map((factor) => factor / size);
    // The second time takes away what rounding left of the first one.
    for (let time: number = 0; time < 2; ++time)
      for (const one of kept) {
        const share: number = one.reduce(
          (sum, factor, index) => sum + factor * left[index]!,
          0,
        );
        for (let index: number = 0; index < left.length; ++index)
          left[index]! -= share * one[index]!;
      }
    const rest: number = lengthOf(left);
    if (rest > DEPENDENT) kept.push(left.map((factor) => factor / rest));
  }
  return kept.map((row): IGearTie => {
    const greatest: number = row.reduce(
      (most, factor) => Math.max(most, Math.abs(factor)),
      0,
    );
    const coordinates: readonly number[] = [...row.keys()].filter(
      (one) => Math.abs(row[one]!) > SLIGHT * greatest,
    );
    return {
      coordinates,
      factors: coordinates.map((one) => row[one]! / greatest),
    };
  });
}

function lengthOf(row: Float64Array): number {
  return Math.sqrt(row.reduce((sum, factor) => sum + factor * factor, 0));
}

/** Share of a row below which what the others do not ask already is rounding. */
const DEPENDENT: number = 1e-9;

/** Share of the greatest factor below which a factor is rounding. */
const SLIGHT: number = 1e-12;
