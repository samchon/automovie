import { watchHost } from "./watchHost";

/**
 * Run an act and count how often it prepared the eased step of a peak.
 *
 * Each preparation asks once which of the peak and its mirror is the earlier one, and
 * nothing else on the way of a step asks that.
 */
export function countEasedSteps<Answer>(
  peak: number,
  act: () => Answer,
): countEasedSteps.ICounted<Answer> {
  const { value, calls } = watchHost(Math, "min", act);
  return {
    value,
    steps: calls.filter((values): boolean =>
      values.length === 2 && values[0] === peak && values[1] === 1 - peak,
    ).length,
  };
}

export namespace countEasedSteps {
  /** What an act answered and how many steps it prepared. */
  export interface ICounted<Answer> {
    /** What the act returned. */
    readonly value: Answer;

    /** The number of preparations. */
    readonly steps: number;
  }
}
