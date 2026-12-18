import type { IMotionSpan } from "./IMotionSpan";

/**
 * The span that one read of a margin proves, or undefined where dividing the
 * gap further would decide nothing. The gap is unproven and holds `time`, and
 * `value` is the margin read there, not negative.
 */
export type MotionMarginProver<State> = (
  state: State,
  gap: IMotionSpan,
  time: number,
  value: number,
) => IMotionSpan | undefined;
