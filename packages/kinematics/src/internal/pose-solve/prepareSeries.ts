import type { IPoseProblem } from "./IPoseProblem";

/**
 * Prepare the factor that shortens or lengthens an even series of steps.
 *
 * Near an answer each step is about the same multiple of the one before. The factor takes
 * that multiple from two steps in a row and goes to where the series would end.
 *
 * It follows B. Irons and R. Tuck, "A version of the Aitken accelerator for computer
 * iteration", 1969, which is known by its rule and was not opened.
 *
 * @returns A function that gives the factor of each step of the series, in its order, and
 *   begins a new series with `null`.
 */
export function prepareSeries(
  freedoms: readonly IPoseProblem.IFreedom[],
): (
  step: Float64Array | null,
) => number {
  let before: Float64Array | null = null;
  let factor: number = 1;
  return (step: Float64Array | null): number => {
    if (step === null) {
      before = null;
      factor = 1;
      return factor;
    }
    const now: Float64Array = step.map(
      (change: number, unknown: number): number => {
        const { width } = freedoms[unknown]!;
        return width > 0 ? change / width : 0;
      },
    );
    if (before !== null) {
      let [along, square]: [number, number] = [0, 0];
      for (const [unknown, last] of before.entries()) {
        const turned: number = now[unknown]! - last;
        along += last * turned;
        square += turned * turned;
      }
      factor =
        square > 0 ? Math.min(Math.max(Math.abs((factor * along) / square), LEAST), MOST) : 1;
    }
    before = now;
    return factor;
  };
}
/** Least and greatest factor, against a division by nearly nothing. */
const LEAST: number = 0.1;

const MOST: number = 2;
