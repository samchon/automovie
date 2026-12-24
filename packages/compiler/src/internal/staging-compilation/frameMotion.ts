import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IMoving } from "./IMoving";
import type { ITimed } from "./ITimed";
import { activeAt } from "./activeAt";
import { bodiesOfFrame } from "./bodiesOfFrame";
import { keptFrames } from "./keptFrames";
import { placeFramesIn } from "./placeFramesIn";
import { readPose } from "./readPose";

/** Tell where frames are and how they move in the world at one second of a movement. */
export function frameMotion(
  { passes, staging, schedule, tracks = [] }: Pick<ITimed, "passes" | "staging" | "schedule"> & Partial<Pick<ITimed, "tracks">>,
  pieces: readonly IAutoMovieResolvedPieces[],
  frames: readonly IAutoMovieResolvedFrame[],
  second: number,
  side: AutoMovieCompilerSide,
): IAutoMovieStagingResult<readonly IMoving[]> {
  // Only a frame that is made of others asks what its bodies carry.
  const isMade: boolean = frames.some(({ type }) => type === "derived");
  const bodies: readonly number[] = isMade ? [...staging.bodies.keys()] : frames.flatMap(bodiesOfFrame);
  const read = (at: number, from: AutoMovieCompilerSide): IAutoMovieStagingResult<IAutoMovieResolvedPose> =>
    readPose({ passes, staging, pieces, bodies, second: at, side: from });
  const pose: IAutoMovieStagingResult<IAutoMovieResolvedPose> = read(second, side);
  if (!pose.success) return pose;
  const kept: ReturnType<typeof keptFrames> = keptFrames(
    { passes, staging, schedule, tracks }, frames, second, side, (at) => read(at, "left"),
  );
  if (!kept.success) return kept;
  const placed: ReturnType<typeof placeFramesIn> = placeFramesIn({
    passes,
    staging,
    pose: pose.value,
    frames,
    relations: isMade ? activeAt(staging, schedule.seconds, second) : [],
    kept: kept.value,
  });
  if (!placed.success) return placed;
  // Every body that is read from curves has rates, so every frame on one has a velocity.
  return { success: true, value: placed.value.map(({ at, velocity }) => ({ at, velocity: velocity! })) };
}
