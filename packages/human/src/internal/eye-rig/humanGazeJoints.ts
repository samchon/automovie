import type { IAutoMovieHumanEyeTurn } from "@automovie/interface";

import type { IHumanChannelMotion } from "../skin-rig/IHumanChannelMotion";
import { HUMAN_EYE_LIMIT } from "./HUMAN_EYE_LIMIT";
import { HUMAN_EYE_TURN } from "./HUMAN_EYE_TURN";

/**
 * How the channels of the gaze turn each eye. A full channel is the turn of the mean
 * adult, or this person's limit where the eye does not go so far.
 *
 * @param limit How far this person's eyes turn, degrees.
 */
export function humanGazeJoints(
  limit: IAutoMovieHumanEyeTurn = {},
): readonly IHumanChannelMotion[] {
  const full = (way: keyof typeof HUMAN_EYE_TURN): number =>
    Math.min(HUMAN_EYE_TURN[way], limit[way] ?? HUMAN_EYE_LIMIT[way]);
  return ([["leftEye", "Left", 1], ["rightEye", "Right", -1]] as const).flatMap(
    ([joint, side, outward]): readonly IHumanChannelMotion[] => [
      {
        channel: `eyeLookDown${side}`,
        joint,
        flexion: full("down"),
        abduction: 0,
        twist: 0,
      },
      {
        channel: `eyeLookUp${side}`,
        joint,
        flexion: -full("up"),
        abduction: 0,
        twist: 0,
      },
      {
        channel: `eyeLookOut${side}`,
        joint,
        flexion: 0,
        abduction: 0,
        twist: outward * full("outer"),
      },
      {
        channel: `eyeLookIn${side}`,
        joint,
        flexion: 0,
        abduction: 0,
        twist: -outward * full("inner"),
      },
    ],
  );
}
