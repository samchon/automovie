import type { IMotionMargin } from "./IMotionMargin";
import type { IMotionSpan } from "./IMotionSpan";
import type { MotionMarginProver } from "./MotionMarginProver";
import { prepareProveMotionMarginRate } from "./prepareProveMotionMarginRate";
import { prepareProveMotionMarginTravel } from "./prepareProveMotionMarginTravel";

/** What one read of a margin proves within the whole span to certify. */
export function prepareProveMotionMargin<State>(
  margin: IMotionMargin<State>,
  path: IMotionSpan,
): MotionMarginProver<State> {
  return margin.type === "rate"
    ? prepareProveMotionMarginRate(margin, path)
    : prepareProveMotionMarginTravel(margin);
}
