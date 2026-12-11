import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";
import { prepareBaseStand } from "./prepareBaseStand";

/**
 * Stand quietly for the whole act: feet planted, the body settling upright
 * over them, the arms hanging relaxed, swaying slightly.
 */
export function baseStand(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IStand<string>,
): IAutoMovieMotionHumanPreparedPart {
  return requireHumanValidation(prepareBaseStand(context, props));
}
