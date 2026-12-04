import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformanceAim,
} from "@automovie/interface";

/**
 * The aiming person, fixed for them: a `none` target's lines on a virtual
 * opponent of the performer's own build, the thigh's middle, where a low kick
 * lands; the chest joint; and the chin, whose mandible's lower border lies at
 * about the third cervical vertebra (Gray's Anatomy), the middle of the
 * cervical spine between the neck's base and the head joint. The opponent
 * stands at the performer's arm's length, the measure a straight arm meets
 * them at. All in metres.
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
    heights: {
      low: body.measure.hipHeight - body.measure.thigh / 2,
      middle: body.measure.chestHeight,
      high: (body.measure.neckHeight + body.measure.headHeight) / 2,
    },
    range: body.measure.upperArm + body.measure.forearm + body.measure.hand,
    body,
    prepareBones,
    ...(subject === undefined ? {} : { subject }),
  };
}
