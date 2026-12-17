import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanSit,
} from "@automovie/interface";

import { UPPER_BODY_YIELDS } from "../entry-support/UPPER_BODY_YIELDS";
import { interrupts as sitInterrupts } from "../seated-placement/sit/interrupts";
import { prepareSit } from "./prepareSit";

/**
 * Sit on the declared seat and hold the resulting posture.
 */
export function everydaySit(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSit.IParams>,
): ReturnType<typeof prepareSit> {
  return prepareSit(context, context.params, {
    interrupts: sitInterrupts,
    yields: UPPER_BODY_YIELDS,
  });
}
