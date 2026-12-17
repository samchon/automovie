import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { AutoMovieMotionHumanExpression } from "../../templates/everyday/tasks/AutoMovieMotionHumanExpression";
import type { compilePainClutch } from "./compilePainClutch";
import { PAIN_PROGRAMS } from "./PAIN_PROGRAMS";
import { preparePainContact } from "./preparePainContact";

/** Guard a sore area and clutch it with one hand for the hold. */
export function planHumanPainClutch(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanExpression.IPainClutch>,
): ReturnType<ReturnType<typeof compilePainClutch>> {
  const {
    site,
    hand = "right",
    hold,
  }: AutoMovieMotionHumanExpression.IPainClutch = context.params;
  return PAIN_PROGRAMS[site](context, {
    ...(hold === undefined ? {} : { lengths: { clutch: hold } }),
    operands: [preparePainContact(site, hand)],
  });
}
