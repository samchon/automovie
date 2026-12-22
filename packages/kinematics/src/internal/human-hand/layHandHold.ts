import { AutoMovieGeometryMotionSampling as Sampling } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
} from "@automovie/interface";

import { HAND_APERTURE_PEAK } from "./HAND_APERTURE_PEAK";
import type { IHandHold } from "./IHandHold";

const { share } = Sampling.prepareMinimumJerk();

/**
 * Lay the fingers of a hold over the joints beneath it.
 *
 * On the way to a hold the fingers open and then close, and on the way back they
 * open and then return to what lies beneath. Both ways start and end at rest, so
 * the fingers never jump.
 */
export function layHandHold(
  hold: IHandHold,
  beneath: readonly IAutoMovieJointPose[],
  second: number,
): readonly IAutoMovieJointPose[] {
  if (second < hold.from || second > hold.until) return beneath;
  const laid: Map<AutoMovieHumanoidBone, IAutoMovieJointPose> = new Map(beneath.map((joint) => [joint.bone, joint]));
  for (const closed of hold.closed.values())
    laid.set(closed.bone, posture(hold, closed,
      laid.get(closed.bone) ?? { bone: closed.bone, flexion: 0, abduction: 0, twist: 0 }, second));
  return [...laid.values()];
}

function posture(
  { from, start, end, until, open, leaving, after }: IHandHold,
  closed: IAutoMovieJointPose,
  beneath: IAutoMovieJointPose,
  second: number,
): IAutoMovieJointPose {
  if (second < start || second > end) {
    const away: number = second < start ? (second - from) / (start - from) : (until - second) / (until - end);
    const held: IAutoMovieJointPose = second < start ? closed : leaving.get(closed.bone) ?? closed;
    const opened: IAutoMovieJointPose = open.get(closed.bone) ?? closed;
    return away < HAND_APERTURE_PEAK ? between(beneath, opened, share(away / HAND_APERTURE_PEAK))
      : between(opened, held, share((away - HAND_APERTURE_PEAK) / (1 - HAND_APERTURE_PEAK)));
  }
  // A hand that goes from one thing to the next without a pause changes over in the first half of the next hold.
  const before: IAutoMovieJointPose | undefined = after?.leaving.get(closed.bone);
  return before && second < (start + end) / 2 ? between(before, closed, share(2 * (second - start) / (end - start))) : closed;
}

function between(a: IAutoMovieJointPose, b: IAutoMovieJointPose, u: number): IAutoMovieJointPose {
  const mix = (x: number | null | undefined, y: number | null | undefined): number => (x ?? 0) + u * ((y ?? 0) - (x ?? 0));
  return { bone: a.bone, flexion: mix(a.flexion, b.flexion), abduction: mix(a.abduction, b.abduction), twist: mix(a.twist, b.twist) };
}
