import type { IAutoMovieResolvedFrame, IAutoMovieResolvedPose, IAutoMovieStagingResult } from "@automovie/interface";
import type { AutoMovieKinematicsFrameReading } from "@automovie/kinematics";

import type { ITimed } from "./ITimed";
import { activeAt } from "./activeAt";
import { placeFramesIn } from "./placeFramesIn";

/**
 * Place every frame that stays where it was at another moment, an inner one before the frame
 * that is made of it.
 *
 * @param poseAt Reads all bodies at the second of a moment.
 */
export function keptFrames(
  { passes, staging, schedule }: Pick<ITimed, "passes" | "staging" | "schedule">,
  frames: readonly IAutoMovieResolvedFrame[],
  poseAt: (second: number) => IAutoMovieStagingResult<IAutoMovieResolvedPose>,
): IAutoMovieStagingResult<readonly AutoMovieKinematicsFrameReading.IKept[]> {
  const kept: AutoMovieKinematicsFrameReading.IKept[] = [];
  const keep = (frame: IAutoMovieResolvedFrame): IAutoMovieStagingResult<null> => {
    if (frame.type !== "derived") return { success: true, value: null };
    for (const inner of frame.of) {
      const one: IAutoMovieStagingResult<null> = keep(inner);
      if (!one.success) return one;
    }
    if (frame.rule.type !== "held") return { success: true, value: null };
    const second: number = schedule.seconds[frame.moment]!;
    const pose: IAutoMovieStagingResult<IAutoMovieResolvedPose> = poseAt(second);
    if (!pose.success) return pose;
    const placed: ReturnType<typeof placeFramesIn> = placeFramesIn({
      passes,
      staging,
      pose: pose.value,
      frames: [frame.of[0]!],
      relations: activeAt(staging, schedule.seconds, second),
      kept,
    });
    if (!placed.success) return placed;
    kept.push({ frame, at: placed.value[0]!.at });
    return { success: true, value: null };
  };
  for (const frame of frames) {
    const one: IAutoMovieStagingResult<null> = keep(frame);
    if (!one.success) return one;
  }
  return { success: true, value: kept };
}
