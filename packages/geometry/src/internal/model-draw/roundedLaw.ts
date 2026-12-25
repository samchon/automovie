import type { IRounded } from "./IRounded";

/**
 * How far rounding may move the result of a law. The law is taken as backward stable:
 * its rounding does no more than a move of each input by a few units of that input's own
 * size. So each input is moved by that and by its own error, both ways, and the moves of
 * the result are added up.
 *
 * @reference N. J. Higham, Accuracy and Stability of Numerical Algorithms, 2nd edition,
 *   section 1.6: the forward error is about the condition of the problem times the
 *   backward error.
 */
export function roundedLaw(
  value: number, inputs: ReadonlyMap<string, IRounded>, evaluate: (
    name: string,
    moved: number,
  ) => number,
): number {
  let error: number = Number.EPSILON * Math.abs(value);
  for (const [name, input] of inputs) {
    const step: number = input.error +
      UNITS * Number.EPSILON * Math.abs(input.value);
    let most: number = 0;
    if (step) for (const moved of [input.value - step, input.value + step]) {
      try {
        most = Math.max(most, Math.abs(evaluate(name, moved) - value));
      } catch (failure) {
        // This move leaves the domain of the law, so the other one bounds the result.
        if (!(failure instanceof RangeError)) throw failure;
      }
    }
    error += most;
  }
  return error;
}

/** Units in the last place by which the rounding inside a law may move each input. */
const UNITS: number = 4;
