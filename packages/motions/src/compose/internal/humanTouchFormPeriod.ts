import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanTouchForm } from "@automovie/interface";

import { HUMAN_TOUCH_FORM_FORMS } from "./HUMAN_TOUCH_FORM_FORMS";

/*
 * The seconds of one repetition of a kind on a body: the span's seconds, or
 * for a kind with a peak speed the period of a sine of the kind's travel at
 * that peak, `2 pi A / v`.
 * Parameter body: The body.
 * Parameter kind: The kind.
 * Parameter seconds: The span's seconds, from
 * `motionHumanTiming.seconds`.
 * Returns: Seconds.
 */
export function humanTouchFormPeriod(
  body: Pick<IAutoMovieMotionHumanBody, "measure">,
  kind: IAutoMovieMotionHumanTouchForm.Kind,
  seconds: number,
): number {
  const form: IAutoMovieMotionHumanTouchForm.IForm = HUMAN_TOUCH_FORM_FORMS[kind];
  return form.speed === undefined
    ? seconds
    : (2 * Math.PI * form.travel * body.measure.hand) / form.speed;
}
