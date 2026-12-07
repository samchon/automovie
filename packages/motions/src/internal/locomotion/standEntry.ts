import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareStandKeys } from "../foot-support/prepareStandKeys";
import { STAND_SETTLE } from "./STAND_SETTLE";

/** The standing posture before the stance's settle begins. */
export function standEntry(
  context: IAutoMovieMotionHumanActionContext,
): IAutoMovieMotionHumanPosture {
  return prepareStandKeys(context, STAND_SETTLE).entry();
}
