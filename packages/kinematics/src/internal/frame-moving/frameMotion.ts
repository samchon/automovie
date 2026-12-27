import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { bodiesRead } from "../frame-owners/bodiesRead";
import { linksRead } from "../frame-owners/linksRead";
import type { ITimed } from "../leg-solving/ITimed";
import type { ILooseFollowed } from "../loose-running/ILooseFollowed";
import { addWarnings } from "../staged-answers/addWarnings";
import type { IMoving } from "./IMoving";
import { keptFrames } from "./keptFrames";
import { placeFramesIn } from "./placeFramesIn";
import { placeStarts } from "./placeStarts";
import { readPose } from "./readPose";
import { relationsRead } from "./relationsRead";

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
  const bodies: readonly number[] = [
    ...new Set(frames.flatMap((frame) => bodiesRead(staging, frame))),
  ];
  const links: ReturnType<typeof linksRead> = linksRead(frames);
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
      links,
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
    if (!starts.success) return addWarnings<IAutoMovieResolvedPose>(starts, [found]);
    const added: readonly IAutoMovieResolvedPose.IBody[] = starts.value.bodies.filter(
      ({ body }) => missing.includes(body),
    );
    if (added.length === 0) return addWarnings(found, [starts]);
    return addWarnings<IAutoMovieResolvedPose>({
      success: true,
      value: { bodies: [...found.value.bodies, ...added] },
    }, [found, starts]);
  };
  const pose: IAutoMovieStagingResult<IAutoMovieResolvedPose> = read(
    second,
    side,
  );
  if (!pose.success) return pose;
  // Keep the line readers on the placement side of the plan. The staging itself is also a record key.
  const scene: typeof staging = frames.some(projects) ? passes.prepareSurfaces(staging) : staging;
  const kept: ReturnType<typeof keptFrames> = keptFrames(
    { passes, staging: scene, schedule, tracks },
    frames,
    second,
    side,
    read,
    looseAt,
  );
  if (!kept.success) return addWarnings<readonly IMoving[]>(kept, [pose]);
  const placed: ReturnType<typeof placeFramesIn> = placeFramesIn({
    passes,
    staging: scene,
    pose: pose.value,
    frames,
    relations: relationsRead(staging, schedule.seconds, frames, second),
    kept: kept.value,
    loose: looseAt(second, side),
  });
  if (!placed.success) return addWarnings<readonly IMoving[]>(placed, [pose, kept]);
  // Every body that is read from curves has rates, so every frame on one has a velocity.
  return addWarnings<readonly IMoving[]>({
    success: true,
    value: placed.value.map(({ at, velocity }) => ({ at, velocity: velocity! })),
  }, [pose, kept, placed]);
}

/** Whether placing a frame or one of its parts needs the surfaces of the stage. */
function projects(frame: IAutoMovieResolvedFrame): boolean {
  return frame.type === "derived" && (frame.rule.type === "projected" || frame.of.some(projects));
}
