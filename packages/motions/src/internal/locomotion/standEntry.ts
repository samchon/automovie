import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { STAND_SETTLE } from "./STAND_SETTLE";
import { prepareStandKeys } from "../foot-support/prepareStandKeys";

/** The standing posture before the stance's settle begins. */
export function standEntry(
  context: IAutoMovieMotionHumanActionContext,
): IAutoMovieMotionHumanPosture {
  return prepareStandKeys(context, STAND_SETTLE).entry();
}
