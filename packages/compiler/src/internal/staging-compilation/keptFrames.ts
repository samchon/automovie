import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import type { AutoMovieKinematicsFrameReading } from "@automovie/kinematics";

import type { ITimed } from "./ITimed";
import { activeAt } from "./activeAt";
import { placeFramesIn } from "./placeFramesIn";
import { tracksAt } from "./tracksAt";

/**
 * Place every frame that the pose of a second does not tell: one that stays where it was at another
 * moment, an inner one before the frame that is made of it, and one that the bases alone place.
 *
 * @param second The second at which the frames are read.
 * @param poseAt Reads all bodies at the second of a moment.
 */
export function keptFrames(
  { passes, staging, schedule, tracks = [] }: Pick<ITimed, "passes" | "staging" | "schedule"> & Partial<Pick<ITimed, "tracks">>,
  frames: readonly IAutoMovieResolvedFrame[],
  second: number,
  side: AutoMovieCompilerSide,
  poseAt: (second: number) => IAutoMovieStagingResult<IAutoMovieResolvedPose>,
): IAutoMovieStagingResult<readonly AutoMovieKinematicsFrameReading.IKept[]> {
  const kept: AutoMovieKinematicsFrameReading.IKept[] = [];
  const keep = (
    frame: IAutoMovieResolvedFrame,
  ): IAutoMovieStagingResult<null> => {
    if (frame.type !== "derived") return { success: true, value: null };
    for (const inner of frame.of) {
      const one: IAutoMovieStagingResult<null> = keep(inner);
      if (!one.success) return one;
    }
    if (frame.rule.type !== "held") return { success: true, value: null };
    const then: number = schedule.seconds[frame.moment]!;
    const pose: IAutoMovieStagingResult<IAutoMovieResolvedPose> = poseAt(then);
    if (!pose.success) return pose;
    const placed: ReturnType<typeof placeFramesIn> = placeFramesIn({
      passes,
      staging,
      pose: pose.value,
      frames: [frame.of[0]!],
      relations: activeAt(staging, schedule.seconds, then),
      kept: [...kept, ...tracksAt(tracks, [frame.of[0]!], then, "left")],
    });
    if (!placed.success) return placed;
    kept.push({ frame, at: placed.value[0]!.at });
    return { success: true, value: null };
  };
  for (const frame of frames) {
    const one: IAutoMovieStagingResult<null> = keep(frame);
    if (!one.success) return one;
  }
  // The same frame may be read inside of one that stays, at another second. That reading ends there.
  return {
    success: true,
    value: [...kept, ...tracksAt(tracks, frames, second, side)],
  };
}
