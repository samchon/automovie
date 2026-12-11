import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { requireStandingEntry } from "../entry-support/requireStandingEntry";
import { prepareStandPart } from "../foot-support/prepareStandPart";
import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";

/**
 * Stand quietly for the whole act: feet planted, the body settling upright
 * over them, the arms hanging relaxed, swaying slightly.
 */
export function baseStand(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IStand<string>,
): IAutoMovieMotionHumanPreparedPart {
  requireStandingEntry(context);
  return requireHumanValidation(prepareStandPart(context, {
    end: props.phases.end,
    ...(props.side === undefined ? {} : { side: props.side }),
    ...(props.sway === undefined ? {} : { sway: props.sway }),
    ...(props.on === undefined ? {} : { on: props.on }),
  }));
}
