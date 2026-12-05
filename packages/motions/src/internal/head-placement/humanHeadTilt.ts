import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";

import { humanJointsPulse } from "../authored-joint-motion/humanJointsPulse";
import { prepareHumanHeadShare } from "../partner-contact/prepareHumanHeadShare";

/**
 * A tilt: the head leans to one side and comes back.
 * Parameter clock: The action's clock.
 * Parameter rise: The instants the tilt starts growing and is full at.
 * Parameter fall: The instants the tilt starts shrinking and is gone at.
 * Parameter degrees: The lateral flexion at its fullest, degrees.
 * Returns: The primitive, on the head.
 */
export function humanHeadTilt(
  clock: IAutoMovieMotionClock,
  rise: readonly [string, string],
  fall: readonly [string, string],
  degrees: number,
): IAutoMovieMotionHumanPrimitive {
  return humanJointsPulse(clock, rise, fall, prepareHumanHeadShare(1)(degrees));
}
