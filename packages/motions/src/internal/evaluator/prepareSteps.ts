import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPosture,
} from "@automovie/interface";
import { prepareReadsPreparedTrack } from "../prepared-track-sampling/prepareReadsPreparedTrack";

import type { IStep } from "./IStep";
import type { Lay } from "./Lay";
import { prepareStep } from "./prepareStep";
import { boneDependencies } from "./boneDependencies";

/**
 * A motion's tracks, in its order.
 */
export function prepareSteps(
  body: IAutoMovieMotionHumanBody,
  motion: IAutoMovieMotionHumanPrepared,
  still: boolean,
  terminal?: number,
): IStep[] {
  const postures: IAutoMovieMotionHumanPreparedPosture[] = [];
  const steps: IStep[] = [];
  for (const track of motion.tracks) {
    if (track.type === "posture") postures[track.slot] = track;
    const lay: Lay | undefined = prepareStep(
      body,
      track,
      track.type === "goals" ? postures[track.slot] : undefined,
      still,
    );
    if (lay === undefined) continue;
    const frame: AutoMovieHumanoidBone | undefined = track.type === "aim"
      ? track.chain.at(-1)!.bone
      : track.type === "limb"
        ? track.on
        : undefined;
    steps.push({
      reads: prepareReadsPreparedTrack(track, terminal),
      lay,
      ...(frame === undefined
        ? {}
        : { dependencies: boneDependencies(body, frame) }),
    });
  }
  return steps;
}
