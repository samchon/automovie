import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";

import { humanJointsAdd } from "../action-channels/humanJointsAdd";
import { humanJointsChannels } from "../action-channels/humanJointsChannels";

/**
 * Angles added and taken back: their share rises over one window and falls
 * over another on the clock's envelope (a nod, a shrug, a flinch), and the
 * joints are written from the first instant to the last on the channels of
 * the angles' own bones.
 * Parameter clock: The action's clock.
 * Parameter rise: The instants the angles start growing and are full at.
 * Parameter fall: The instants the angles start shrinking and are gone at.
 * Parameter peak: The angles at their fullest.
 * Returns: The primitive.
 */
export function humanJointsPulse(
  clock: IAutoMovieMotionClock,
  rise: readonly [string, string],
  fall: readonly [string, string],
  peak: IAutoMovieMotionHumanJoints.Angles,
): IAutoMovieMotionHumanPrimitive {
  const angles: readonly (readonly [
    AutoMovieHumanoidBone,
    readonly [number, number, number],
  ])[] = Object.entries(peak) as [
    AutoMovieHumanoidBone,
    readonly [number, number, number],
  ][];
  const envelope: (t: number) => number = clock.envelope(rise, fall);
  return humanJointsAdd({
    channels: humanJointsChannels(peak),
    start: clock.time(rise[0]),
    end: clock.time(fall[1]),
    delta: (t: number): IAutoMovieMotionHumanJoints.Angles => {
      const weight: number = envelope(t);
      const out: IAutoMovieMotionHumanJoints.Angles = {};
      for (const [bone, full] of angles)
        out[bone] = [full[0] * weight, full[1] * weight, full[2] * weight];
      return out;
    },
  });
}
