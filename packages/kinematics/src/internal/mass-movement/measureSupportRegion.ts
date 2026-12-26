import type { IBearingQuestion } from "./IBearingQuestion";
import type { ILoadRegion } from "./ILoadRegion";
import { prepareRoundSupport } from "./prepareRoundSupport";

/**
 * Outline what contacts on any planes bear under round friction cones.
 *
 * @param tolerance How far a curved rim may pass a side, metres.
 */
export function measureSupportRegion(
  question: IBearingQuestion,
  tolerance: number,
  witnesses: boolean = true,
): ILoadRegion {
  return prepareRoundSupport(question.contacts, tolerance, witnesses)(question);
}
