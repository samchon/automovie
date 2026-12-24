import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrameDerived,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieStagedBody,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import type { IMeasureSource } from "../motion-measuring/IMeasureSource";
import type { ITrack } from "../motion-measuring/ITrack";
import { laidFrame } from "../motion-measuring/laidFrame";
import { sourceTrack } from "../motion-measuring/sourceTrack";
import type { IDifference } from "./IDifference";
import { answerSources } from "./answerSources";
import { askWithin } from "./askWithin";
import { joinTimes } from "./joinTimes";
import { leastValue } from "./leastValue";
import { linkFrame } from "./linkFrame";
import { sourceAttitude } from "./sourceAttitude";
import { sourceOpposite } from "./sourceOpposite";
import { trackApart } from "./trackApart";

/**
 * Find the times in which the root of a body differs from the motion before the corrections.
 *
 * Both the distance and the turn are judged as every measure is. A time in which it is not
 * decided whether they are above the tolerance lies at the tolerance itself, and is left out.
 *
 * @param interval Seconds in which both motions have the body.
 */
export function compareRoot(
  context: IMeasureContext,
  laid: IAutoMovieStagedMotion,
  number: number,
  interval: IAutoMovieMotionInterval,
): readonly IRootDifference[] {
  if (isSameRoot(context.motion, laid, number)) return [];
  const { angle, distance, time } = context.staging.staging.tolerance;
  const root: IAutoMovieResolvedFrameFixed = linkFrame(number, 0);
  const from: IAutoMovieResolvedFrameDerived = laidFrame(root);
  const track: ITrack = trackApart(context, laid, root, interval);
  const shift: IMeasureSource = sourceTrack(
    track,
    { type: "distance", from, to: root, along: null },
    0,
    "m",
    null,
    time,
  );
  const turn: IMeasureSource = sourceAttitude(track);
  const differs = (
    source: IMeasureSource,
    tolerance: number,
  ): readonly IAutoMovieMotionInterval[] =>
    answerSources(null, [askWithin(source, -Infinity, 0, tolerance)], false, interval, "right", time)
      .filter(({ outcome }) => outcome.type === "nearest")
      .map((answer) => answer.interval);
  const greatest = (
    source: IMeasureSource,
    during: IAutoMovieMotionInterval,
    resolution: number,
  ): { readonly value: number; readonly second: number } => {
    const found = leastValue(sourceOpposite(source), during, resolution, time);
    return typeof found === "string"
      ? { value: 0, second: during.start }
      : { value: -found.value, second: found.second };
  };
  return joinTimes([...differs(shift, distance), ...differs(turn, angle)]).map((
    during,
  ): IRootDifference => {
    const [moved, turned] = [greatest(shift, during, distance / 100), greatest(turn, during, angle / 100)];
    // Of a root that only turns no second of a greatest length can be told.
    return { interval: during, most: moved.value, worst: moved.value > distance ? moved.second : turned.second, turn: turned.value };
  });
}

/** A time in which a root is elsewhere or turned otherwise than before the corrections. */
interface IRootDifference extends IDifference {
  /** The greatest turn between both attitudes, degrees. */
  readonly turn: number;
}

/** Whether both motions place a root by the same numbers, which most of them do. */
function isSameRoot(
  played: IAutoMovieStagedMotion,
  laid: IAutoMovieStagedMotion,
  number: number,
): boolean {
  const [a, b]: readonly [IAutoMovieStagedBody, IAutoMovieStagedBody] = [
    played.bodies[number]!,
    laid.bodies[number]!,
  ];
  if (a.placements.length !== b.placements.length) return false;
  return a.placements.every((one, index) => {
    const other = b.placements[index]!;
    // What another body holds can differ through that body alone.
    if (one.type !== "free" || other.type !== "free") return false;
    if (
      one.interval.start !== other.interval.start || one.interval.end !== other.interval.end
    )
      return false;
    return ([[one.place, other.place], [one.attitude, other.attitude]] as const).every((
      [own, before],
    ) => {
      const [curve, beside] = [played.curves[own]!, laid.curves[before]!];
      return isSameList(curve.times, beside.times) && isSameList(curve.coefficients, beside.coefficients) && !curve.repeats && !beside.repeats;
    });
  });
}

function isSameList(a: Float64Array, b: Float64Array): boolean {
  return a.length === b.length && a.every((one, index) => one === b[index]);
}
