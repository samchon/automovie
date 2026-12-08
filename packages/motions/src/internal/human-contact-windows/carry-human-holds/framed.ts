import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

/**
 * The bone an action's goal for an arm rides at a film second; none for a goal
 * laid in the world and for an arm with none.
 */
export function framed(
  segment: IAutoMovieMotionHumanSegment,
  side: AutoMovieHumanSide,
  time: number,
): AutoMovieHumanoidBone | undefined {
  const arm: AutoMovieHumanLimb = `${side}Arm`;
  const { tracks, end } = segment.motion;
  for (let i: number = tracks.length - 1; i >= 0; --i) {
    const track: IAutoMovieMotionHumanPreparedTrack = tracks[i]!;
    if (track.type === "posture" && track.channels.includes(arm))
      return track.read(Math.min(end, time - segment.offset)).limbs[arm]?.on;
  }
  return undefined;
}
