import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import type { ILooseFollowed } from "../loose-running/ILooseFollowed";
import { addWarnings } from "../staged-answers/addWarnings";
import type { IMoving } from "./IMoving";
import { frameNeeds } from "./frameNeeds";
import { keptFrames } from "./keptFrames";
import { placeFramesIn } from "./placeFramesIn";
import { placeStarts } from "./placeStarts";
import { readPose } from "./readPose";
import { relationsRead } from "./relationsRead";

/** Place frames before a solved pose has rates or has been written to the curves. */
export function frameMotion(
  timed: ITimeline,
  pieces: readonly IAutoMovieResolvedPieces[],
  frames: readonly IAutoMovieResolvedFrame[],
  second: number,
  side: AutoMovieCompilerSide,
  looseAt: ILooseFollowed["placeAt"] | undefined,
  solved: IAutoMovieResolvedPose | undefined,
): ReturnType<typeof placeFramesIn>;
/**
 * Tell where frames are and how they move in the world at one second of a movement.
 *
 * @param looseAt Tells where the frames on loose parts are among them. Absent, one of them has no place.
 */
export function frameMotion(
  timed: ITimeline,
  pieces: readonly IAutoMovieResolvedPieces[],
  frames: readonly IAutoMovieResolvedFrame[],
  second: number,
  side: AutoMovieCompilerSide,
  looseAt?: ILooseFollowed["placeAt"],
): IAutoMovieStagingResult<readonly IMoving[]>;
export function frameMotion(
  { passes, staging, schedule, tracks = [], framePieces }: ITimeline,
  pieces: readonly IAutoMovieResolvedPieces[],
  frames: readonly IAutoMovieResolvedFrame[],
  second: number,
  side: AutoMovieCompilerSide,
  looseAt: ILooseFollowed["placeAt"] = () => [],
  solved?: IAutoMovieResolvedPose,
): ReturnType<typeof placeFramesIn> {
  const relations = relationsRead(staging, schedule.seconds, frames, second);
  const needs = frameNeeds({ staging, frames, relations });
  let starts: IAutoMovieStagingResult<IAutoMovieResolvedPose> | null = null;
  const read = (
    at: number,
    from: AutoMovieCompilerSide,
    plan: ReturnType<typeof frameNeeds> = needs,
    needed: readonly number[] = [...plan.named],
  ): IAutoMovieStagingResult<IAutoMovieResolvedPose> => {
    if (needed.length === 0) return { success: true, value: { bodies: [] } };
    const found: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
      passes,
      staging,
      pieces,
      ...(framePieces && { framePieces }),
      bodies: needed,
      links: plan.read,
      second: at,
      side: from,
    });
    if (!found.success) return found;
    const missing: readonly number[] = needed.filter(
      (body) =>
        !found.value.bodies.some((one) => one.body === body) &&
        schedule.seconds[staging.bodies[body]!.from] === at,
    );
    if (missing.length === 0) return found;
    starts ??= placeStarts({ passes, staging });
    if (!starts.success)
      return addWarnings<IAutoMovieResolvedPose>(starts, [found]);
    const added: readonly IAutoMovieResolvedPose.IBody[] = starts.value.bodies.filter(
      ({ body }) => missing.includes(body),
    );
    if (added.length === 0) return addWarnings(found, [starts]);
    return addWarnings<IAutoMovieResolvedPose>(
      {
        success: true,
        value: { bodies: [...found.value.bodies, ...added] },
      },
      [found, starts],
    );
  };
  // A frame kept from another moment still reads the curves at that moment.
  const pose: IAutoMovieStagingResult<IAutoMovieResolvedPose> = read(
    second,
    side,
    needs,
    solved && [...needs.named].filter((body) => !solved.bodies.some((one) => one.body === body)),
  );
  if (!pose.success) return pose;
  // Keep the line readers on the placement side of the plan. The staging itself is also a record key.
  const scene: typeof staging = frames.some(projects)
    ? passes.prepareSurfaces(staging)
    : staging;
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
    pose: solved === undefined
      ? pose.value
      : { bodies: [...solved.bodies, ...pose.value.bodies] },
    frames,
    relations,
    needs,
    kept: kept.value,
    loose: looseAt(second, side),
  });
  if (!placed.success)
    return addWarnings<readonly IMoving[]>(placed, [pose, kept]);
  if (solved !== undefined) return addWarnings(placed, [pose, kept]);
  // Every body that is read from curves has rates, so every frame on one has a velocity.
  return addWarnings<readonly IMoving[]>(
    {
      success: true,
      value: placed.value.map(({ at, velocity }) => ({
        at,
        velocity: velocity!,
      })),
    },
    [pose, kept, placed],
  );
}

type ITimeline = Pick<ITimed, "staging" | "schedule"> & Partial<Pick<ITimed, "tracks">> & {
  readonly framePieces?: Parameters<typeof readPose>[0]["framePieces"];
  readonly passes: Pick<ITimed["passes"], "sweepTree" | "placeFrames" | "startsOf" | "prepareSurfaces">;
};

/** Whether placing a frame or one of its parts needs the surfaces of the stage. */
function projects(frame: IAutoMovieResolvedFrame): boolean {
  return frame.type === "derived" &&
    (frame.rule.type === "projected" ||
    frame.of.some(projects));
}
