import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import type { ITimed } from "../leg-solving/ITimed";
import type { ILooseFollowed } from "../loose-running/ILooseFollowed";
import type { IMoving } from "./IMoving";
import { activeAt } from "./activeAt";
import { keptFrames } from "./keptFrames";
import { placeFramesIn } from "./placeFramesIn";
import { placeStarts } from "./placeStarts";
import { readPose } from "./readPose";

/**
 * Tell where frames are and how they move in the world at one second of a movement.
 *
 * @param looseAt Tells where the frames on loose parts are among them. Absent, one of them has no place.
 */
export function frameMotion(
  { passes, staging, schedule, tracks = [] }: Pick<ITimed, "passes" | "staging" | "schedule"> & Partial<Pick<ITimed, "tracks">>,
  pieces: readonly IAutoMovieResolvedPieces[],
  frames: readonly IAutoMovieResolvedFrame[],
  second: number,
  side: AutoMovieCompilerSide,
  looseAt: ILooseFollowed["placeAt"] = () => [],
): IAutoMovieStagingResult<readonly IMoving[]> {
  // Only a frame that is made of others asks what its bodies carry.
  const isMade: boolean = frames.some(({ type }) => type === "derived");
  const bodies: readonly number[] = isMade
    ? [...staging.bodies.keys()]
    : frames.flatMap(bodiesOfFrame);
  let starts: IAutoMovieStagingResult<IAutoMovieResolvedPose> | null = null;
  const read = (
    at: number,
    from: AutoMovieCompilerSide,
  ): IAutoMovieStagingResult<IAutoMovieResolvedPose> => {
    const found: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
      passes,
      staging,
      pieces,
      bodies,
      second: at,
      side: from,
    });
    if (!found.success) return found;
    const missing: readonly number[] = bodies.filter(
      (body) =>
        !found.value.bodies.some((one) => one.body === body) &&
        schedule.seconds[staging.bodies[body]!.from] === at,
    );
    if (missing.length === 0) return found;
    starts ??= placeStarts({ passes, staging });
    if (!starts.success) return starts;
    const added: readonly IAutoMovieResolvedPose.IBody[] = starts.value.bodies.filter(
      ({ body }) => missing.includes(body),
    );
    if (added.length === 0) return found;
    return {
      success: true,
      value: { bodies: [...found.value.bodies, ...added] },
    };
  };
  const pose: IAutoMovieStagingResult<IAutoMovieResolvedPose> = read(
    second,
    side,
  );
  if (!pose.success) return pose;
  const kept: ReturnType<typeof keptFrames> = keptFrames(
    { passes, staging, schedule, tracks },
    frames,
    second,
    side,
    read,
    looseAt,
  );
  if (!kept.success) return kept;
  const placed: ReturnType<typeof placeFramesIn> = placeFramesIn({
    passes,
    staging,
    pose: pose.value,
    frames,
    relations: isMade ? activeAt(staging, schedule.seconds, second) : [],
    kept: kept.value,
    loose: looseAt(second, side),
  });
  if (!placed.success) return placed;
  // Every body that is read from curves has rates, so every frame on one has a velocity.
  return {
    success: true,
    value: placed.value.map(({ at, velocity }) => ({ at, velocity: velocity! })),
  };
}
