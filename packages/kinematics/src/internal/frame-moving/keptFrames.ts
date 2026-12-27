import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { bodiesRead } from "../frame-owners/bodiesRead";
import type { ITimed } from "../leg-solving/ITimed";
import type { ILooseFollowed } from "../loose-running/ILooseFollowed";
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
  timed: Pick<ITimed, "passes" | "staging" | "schedule"> & Partial<Pick<ITimed, "tracks">>,
  frames: readonly IAutoMovieResolvedFrame[],
  second: number,
  side: AutoMovieCompilerSide,
  poseAt: (
    second: number,
    side: AutoMovieCompilerSide,
  ) => IAutoMovieStagingResult<IAutoMovieResolvedPose>,
  looseAt: ILooseFollowed["placeAt"] = () => [],
): IAutoMovieStagingResult<readonly AutoMovieKinematicsFrameReading.IKept[]> {
  const { passes, staging, schedule: { seconds }, tracks = [] } = timed;
  /** When a frame of another second is read, or `null` for one of this second. */
  const thenOf = (
    frame: IAutoMovieResolvedFrameDerived,
  ): AutoMovieKinematicsFrameReading.IDelayed | null => {
    const { rule, moment } = frame;
    if (rule.type === "held")
      return { second: seconds[moment]!, side: "left", stands: true };
    if (rule.type !== "delayed") return null;
    const ago: number = second - rule.seconds;
    // A knot is a sum of two seconds. Its difference misses the moment by the rounding, and then one side would be read as the other.
    let then: number = ago;
    const radius = ROUNDING * Math.max(1, Math.abs(second));
    if (ago !== second) for (const time of seconds) {
      if (!(Math.abs(time - ago) <= radius)) continue;
      if (time === ago || (then !== ago && then !== time)) {
        then = ago;
        break;
      }
      then = time;
    }
    return AutoMovieKinematicsFrameReading.delay(
      { ...frame, rule: { ...rule, seconds: 0 } },
      then,
      side,
      seconds[0]!,
      (body) => seconds[staging.bodies[body]!.from]!,
    );
  };
  const kept: AutoMovieKinematicsFrameReading.IKept[] = [];
  const keep = (
    frame: IAutoMovieResolvedFrame,
  ): IAutoMovieStagingResult<null> => {
    if (frame.type !== "derived") return { success: true, value: null };
    const then: AutoMovieKinematicsFrameReading.IDelayed | null = thenOf(frame);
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
    if (!starts.success) return starts;
    const stands: ReadonlySet<number> = new Set(starts.value.map(({ body }) => body));
    const read: readonly number[] = bodiesRead(staging, inner);
    const pose: IAutoMovieStagingResult<IAutoMovieResolvedPose> = read.length > 0 && read.every((body) => stands.has(body))
      ? { success: true, value: { bodies: starts.value } }
      : poseAt(then.second, then.side);
    if (!pose.success) return pose;
    const within: ReturnType<typeof keptFrames> = keptFrames(
      timed,
      [inner],
      then.second,
      then.side,
      poseAt,
      looseAt,
    );
    if (!within.success) return within;
    const placed: ReturnType<typeof placeFramesIn> = placeFramesIn({
      passes,
      staging,
      pose: { bodies: [...starts.value, ...pose.value.bodies.filter(({ body }) => !stands.has(body))] },
      frames: [inner],
      relations: relationsRead(staging, seconds, [inner], then.second),
      kept: within.value,
      loose: looseAt(then.second, then.side),
    });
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
    if (!one.success) return one;
  }
  // The same frame may be read inside of one that stays, at another second. That reading ends there.
  return {
    success: true,
    value: [...kept, ...tracksAt(tracks, frames, second, side)],
  };
}

/** Greatest share by which the sum and the difference of two seconds may be rounded. */
const ROUNDING: number = 4 * Number.EPSILON;
