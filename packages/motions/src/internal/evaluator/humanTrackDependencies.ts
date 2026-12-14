import type {
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { boneDependencies } from "./boneDependencies";

// A selected goal fit can couple the two arms and collide with any prior joint.
const FIT_CHANNELS: readonly AutoMovieMotionHumanChannel[] = [
  "root",
  "trunk",
  "head",
  "leftArm",
  "rightArm",
  "leftHand",
  "rightHand",
  "leftLeg",
  "rightLeg",
];

/** The earlier writes needed by a selected track in either planning or playback. */
export function humanTrackDependencies(
  body: IAutoMovieMotionHumanBody,
  track: IAutoMovieMotionHumanPreparedTrack,
): readonly AutoMovieMotionHumanChannel[] | undefined {
  if (track.type === "goals") return FIT_CHANNELS;
  const frame: AutoMovieHumanoidBone | undefined = track.type === "aim"
    ? track.chain.at(-1)!.bone
    : track.type === "limb"
      ? track.on
      : track.type === "level"
        ? track.bone
        : undefined;
  return frame === undefined ? undefined : boneDependencies(body, frame);
}
