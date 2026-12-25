import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { chainCurves } from "./chainCurves";
import { cutCurve } from "./cutCurve";
import { standCurve } from "./standCurve";

/**
 * Put new numbers into a curve between two seconds and leave the rest of it as it is.
 *
 * Behind the end of the new curve its last value stays. Where there was no curve before, the
 * numbers stand on both sides, so the answer covers the whole life.
 *
 * @param props.before The curve so far over the whole life, or `null`.
 * @param props.curve The new one from `time.start` on, or `null` when `values` stay.
 * @param props.values The numbers at `time.start`.
 */
export function overwriteCurve(props: {
  readonly kind: IAutoMovieStagedCurve["kind"];
  readonly before: IAutoMovieStagedCurve | null;
  readonly curve: IAutoMovieStagedCurve | null;
  readonly values: Float64Array;
  readonly time: IAutoMovieMotionInterval;
  readonly life: IAutoMovieMotionInterval;
}): IAutoMovieStagedCurve {
  const { kind, before, curve, values, time, life } = props;
  if (life.end === life.start) return standCurve(kind, values, life);
  const parts: IAutoMovieStagedCurve[] = [];
  const pushCut = (
    existing: IAutoMovieStagedCurve,
    from: number,
    to: number,
  ): void => {
    const cut: IAutoMovieStagedCurve = cutCurve(existing, from, to);
    const first: number = cut.times[0]!;
    const last: number = cut.times.at(-1)!;
    if (first > from) {
      const head: Float64Array = new Float64Array(cut.width);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(
        cut,
        first,
        "right",
        head,
        null,
        0,
      );
      parts.push(standCurve(kind, head, { start: from, end: first }));
    }
    parts.push(cut);
    if (last < to) {
      const tail: Float64Array = new Float64Array(cut.width);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(
        cut,
        last,
        "left",
        tail,
        null,
        0,
      );
      parts.push(standCurve(kind, tail, { start: last, end: to }));
    }
  };
  if (life.start < time.start) {
    if (before === null)
      parts.push(standCurve(kind, values, { start: life.start, end: time.start }));
    else pushCut(before, life.start, time.start);
  }
  let reached: number = time.start;
  let stay: Float64Array = values;
  if (curve !== null) {
    const part: IAutoMovieStagedCurve = cutCurve(curve, time.start, time.end);
    if (part.times[0]! > time.start)
      parts.push(standCurve(kind, values, { start: time.start, end: part.times[0]! }));
    parts.push(part);
    reached = part.times.at(-1)!;
    stay = new Float64Array(values.length);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(
      part,
      reached,
      "left",
      stay,
      null,
      0,
    );
  }
  if (reached < time.end)
    parts.push(standCurve(kind, stay, { start: reached, end: time.end }));
  if (time.end < life.end) {
    if (before === null)
      parts.push(standCurve(kind, stay, { start: time.end, end: life.end }));
    else pushCut(before, time.end, life.end);
  }
  return chainCurves(parts);
}
