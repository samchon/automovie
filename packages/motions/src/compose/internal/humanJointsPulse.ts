import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";
import { humanJointsAdd } from "./humanJointsAdd";
import { humanJointsChannels } from "./humanJointsChannels";

/*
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
  return humanJointsAdd({
    channels: humanJointsChannels(peak),
    from: clock.at(rise[0]),
    to: clock.at(fall[1]),
    delta: (seconds: number): IAutoMovieMotionHumanJoints.Angles => {
      const share: number = clock.envelope(rise, fall, seconds);
      const out: IAutoMovieMotionHumanJoints.Angles = {};
      for (const [bone, full] of Object.entries(peak) as [
        AutoMovieHumanoidBone,
        readonly [number, number, number],
      ][])
        out[bone] = [full[0] * share, full[1] * share, full[2] * share];
      return out;
    },
  });
}
