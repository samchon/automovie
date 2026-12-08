import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformanceAim,
} from "@automovie/interface";

import { readHumanAimHeights } from "./readHumanAimHeights";

/**
 * The aiming person, fixed for them: a `none` target's lines
 * (`readHumanAimHeights`) on a virtual opponent who stands at the performer's
 * arm's length, the measure a straight arm meets them at. All in metres.
 * Parameter body: The performer's body.
 * Parameter prepareBones: The stage that reads their bones on a posture, read
 * only for a `self` target or a prop they carry.
 * Parameter subject: Their subject id.
 * Returns: The aiming person.
 */
export function prepareHumanAimPerformer(
  body: IAutoMovieMotionHumanBody,
  prepareBones: IAutoMovieMotionHumanPerformanceAim.IOwn["prepareBones"],
  subject?: string,
): IAutoMovieMotionHumanPerformanceAim.IOwn {
  return {
    heights: readHumanAimHeights(body),
    range: body.measure.upperArm + body.measure.forearm + body.measure.hand,
    body,
    prepareBones,
    ...(subject === undefined ? {} : { subject }),
  };
}
