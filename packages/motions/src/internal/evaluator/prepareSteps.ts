import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPosture,
} from "@automovie/interface";

import { prepareReadsPreparedTrack } from "../prepared-track-sampling/prepareReadsPreparedTrack";
import type { IStep } from "./IStep";
import type { Lay } from "./Lay";
import { humanTrackDependencies } from "./humanTrackDependencies";
import { prepareStep } from "./prepareStep";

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
    const dependencies: ReturnType<typeof humanTrackDependencies> = humanTrackDependencies(
      body,
      track,
    );
    steps.push({
      reads: prepareReadsPreparedTrack(track, terminal),
      ...(track.source === undefined ? {} : { source: track.source }),
      lay,
      ...(dependencies === undefined ? {} : { dependencies }),
    });
  }
  return steps;
}
