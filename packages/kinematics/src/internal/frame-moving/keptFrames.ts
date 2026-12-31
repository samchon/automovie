import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import type { ILooseFollowed } from "../loose-running/ILooseFollowed";
import { frameNeeds } from "./frameNeeds";
import { frameSecond } from "./frameSecond";
import { placeFramesIn } from "./placeFramesIn";
import { relationsRead } from "./relationsRead";
import { startsAt } from "./startsAt";
import { tracksAt } from "./tracksAt";

/**
 * Place every frame that the pose of a second does not tell: one that stays where it was at another
 * moment, one that follows with a delay, and one that the bases alone place.
 *
 * What such a frame names is placed at its own second first, however many of them stand inside of each
 * other. One with a delay goes on, so it has the velocity of that second. It stands until its delay has
 * passed. One that stays from the first second of its bodies is where they are stated to start, whatever
 * the movement makes of them at that second.
 *
 * @param second The second at which the frames are read.
 * @param poseAt Reads the bodies of the frames at another second.
 * @param looseAt Tells where the frames on loose parts are there. Absent, one of them has no place.
 */
export function keptFrames(
  timed: Pick<ITimed, "staging" | "schedule"> & Partial<Pick<ITimed, "tracks">> & {
    readonly passes: Pick<IPasses, "sweepTree" | "placeFrames" | "startsOf">;
  },
  frames: readonly IAutoMovieResolvedFrame[],
  second: number,
  side: AutoMovieCompilerSide,
  poseAt: (
    second: number,
    side: AutoMovieCompilerSide,
    needs?: ReturnType<typeof frameNeeds>,
  ) => IAutoMovieStagingResult<IAutoMovieResolvedPose>,
  looseAt: ILooseFollowed["placeAt"] = () => [],
): IAutoMovieStagingResult<readonly AutoMovieKinematicsFrameReading.IKept[]> {
  const { passes, staging, schedule: { seconds }, tracks = [] } = timed;
  const warnings: IPasses.IFinding[] = [];
  const kept: AutoMovieKinematicsFrameReading.IKept[] = [];
  const keep = (
    frame: IAutoMovieResolvedFrame,
  ): IAutoMovieStagingResult<null> => {
    if (frame.type !== "derived") return { success: true, value: null };
    const then: AutoMovieKinematicsFrameReading.IDelayed | null = frameSecond(
      timed,
      frame,
      second,
      side,
    );
    if (then === null) {
      for (const inner of frame.of) {
        const one: IAutoMovieStagingResult<null> = keep(inner);
        if (!one.success) return one;
      }
      return { success: true, value: null };
    }
    const inner: IAutoMovieResolvedFrame = frame.of[0]!;
    const starts: ReturnType<typeof startsAt> = frame.rule.type === "held"
      ? startsAt(timed, seconds, then.second)
      : { success: true, value: [] };
    if (starts.warnings) warnings.push(...starts.warnings);
    if (!starts.success) return starts;
    const stands: ReadonlySet<number> = new Set(
      starts.value.map(({ body }) => body),
    );
    const relations = relationsRead(staging, seconds, [inner], then.second);
    const needs = frameNeeds({ staging, frames: [inner], relations });
    const read = [...needs.named];
    const pose: IAutoMovieStagingResult<IAutoMovieResolvedPose> = read.length > 0 && read.every((
      body,
    ) => stands.has(body))
      ? { success: true, value: { bodies: starts.value } }
      : poseAt(then.second, then.side, needs);
    if (pose.warnings) warnings.push(...pose.warnings);
    if (!pose.success) return pose;
    const within: ReturnType<typeof keptFrames> = keptFrames(
      timed,
      [inner],
      then.second,
      then.side,
      poseAt,
      looseAt,
    );
    if (within.warnings) warnings.push(...within.warnings);
    if (!within.success) return within;
    const placed: ReturnType<typeof placeFramesIn> = placeFramesIn({
      passes,
      staging,
      pose: {
        bodies: [
          ...starts.value,
          ...pose.value.bodies.filter(({ body }) => !stands.has(body)),
        ],
      },
      frames: [inner],
      relations,
      needs,
      kept: within.value,
      loose: looseAt(then.second, then.side),
    });
    if (placed.warnings) warnings.push(...placed.warnings);
    if (!placed.success) return placed;
    const { at, velocity } = placed.value[0]!;
    kept.push(
      { frame, at, ...(then.stands || velocity === null ? {} : { velocity }) },
      // One that stays is at one place at every second, so it is known here as well.
      ...within.value.filter(
        ({ frame: one }) => one.type === "derived" && one.rule.type === "held",
      ),
    );
    return { success: true, value: null };
  };
  for (const frame of frames) {
    const one: IAutoMovieStagingResult<null> = keep(frame);
    if (!one.success) return warnings.length ? { ...one, warnings } : one;
  }
  // The same frame may be read inside of one that stays, at another second. That reading ends there.
  return {
    success: true,
    ...(warnings.length ? { warnings } : {}),
    value: [...kept, ...tracksAt(tracks, frames, second, side)],
  };
}
