import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { lineCurve } from "../curve-writing/lineCurve";
import type { IMoving } from "../frame-moving/IMoving";
import { WORLD } from "../frame-moving/WORLD";
import { frameMotion } from "../frame-moving/frameMotion";
import { relativeMotion } from "../frame-moving/relativeMotion";
import type { ITimed } from "../leg-solving/ITimed";

/**
 * Give the frames with a delay in some statements a track of their own at the
 * seconds at which poses are read.
 *
 * A pose tells nothing of an earlier second. What was then is finished, so such
 * a frame is a known place with a known velocity, like one of another movement.
 * One that has no place there gets no track, and whoever places it tells that.
 *
 * @param pieces The movement in which the frames are read.
 * @param statements Numbers of the statements that a pose shall serve.
 * @param seconds The seconds of these poses.
 * @returns The same object where no such statement has a frame with a delay.
 */
export function followDelays(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  statements: Iterable<number>,
  seconds: readonly number[],
  side: AutoMovieCompilerSide,
): ITimed {
  const { staging } = timed;
  // Several statements can contribute tracks. Keep declaration order even
  // when the caller asks twice or supplies only a subset in another order.
  let delayed: Set<number> | undefined;
  for (const number of statements)
    if (staging.statements[number]?.frames.some(needsTrack))
      (delayed ??= new Set()).add(number);
  if (!delayed) return timed;
  const samples = new Set(seconds);
  const tracks: AutoMovieKinematicsFrameReading.ITrack[] = [];
  const follow = (frame: IAutoMovieResolvedFrame): IAutoMovieResolvedFrame => {
    if (frame.type !== "derived" || frame.rule.type === "base") return frame;
    if (frame.rule.type !== "delayed") {
      const of: readonly IAutoMovieResolvedFrame[] = frame.of.map(follow);
      return of.every((one, index) => one === frame.of[index])
        ? frame
        : { ...frame, of };
    }
    // Its content tells it from every other track, because the frame itself stands in it.
    const own: IAutoMovieResolvedFrameDerived = {
      ...frame,
      rule: { type: "base", frame: { type: "body", body: "" } },
      of: [frame],
    };
    for (const second of samples) {
      if (second === Infinity) continue;
      const read: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
        timed,
        pieces,
        [frame],
        second,
        side,
      );
      if (!read.success) continue;
      const { place, attitude } = relativeMotion(WORLD, read.value[0]!);
      tracks.push({
        frame: own,
        interval: { start: second, end: second },
        place: writeCurve("place", second, place),
        attitude: writeCurve("attitude", second, attitude),
      });
    }
    return own;
  };

  const followed = staging.statements.slice();
  for (const number of [...delayed].sort((a, b) => a - b)) {
    const one = staging.statements[number]!;
    followed[number] = { ...one, frames: one.frames.map(follow) };
  }
  return {
    ...timed,
    staging: { ...staging, statements: followed },
    tracks: [...timed.tracks, ...tracks],
  };
}

/** A base already owns its track. A held frame can still read a delay. */
function needsTrack(frame: IAutoMovieResolvedFrame): boolean {
  return frame.type === "derived" && frame.rule.type !== "base" &&
    (frame.rule.type === "delayed" || frame.of.some(needsTrack));
}

/** A curve that has some values and rates at its first second, which alone is read. */
function writeCurve(
  kind: "place" | "attitude",
  second: number,
  {
    values,
    rates,
  }: { readonly values: Float64Array; readonly rates: Float64Array },
): IAutoMovieStagedCurve {
  return lineCurve(
    kind,
    second,
    second + 1,
    values,
    values.map((value, index) => value + rates[index]!),
  );
}
