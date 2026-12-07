import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

export function prepareHeldPhoneRefusal(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  subject: string,
): (
  t: number,
  reason: string,
  value: number | null,
) => AutoMovieMotionHumanRefusal {
  const fix: string = `pick up ${subject} with its screen facing the ear in the ${side} hand, or choose a grip and hand that let the case and arm clear the head`;
  return (
    t: number,
    reason: string,
    value: number | null,
  ): AutoMovieMotionHumanRefusal =>
    new AutoMovieMotionHumanRefusal({
      kind: "reach",
      performer: context.subject,
      act: "handToFace",
      axis: "region",
      value,
      reason: `${reason} at ${t.toFixed(3)} s`,
      fix,
    });
}
