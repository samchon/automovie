import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
} from "@automovie/interface";

import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureRange } from "./IMeasureRange";
import type { IMeasureSource } from "./IMeasureSource";
import type { ITrack } from "./ITrack";
import type { ITrackEnd } from "./ITrackEnd";
import type { ITrackSpan } from "./ITrackSpan";
import { heightRange } from "./heightRange";
import { prepareCover } from "./prepareCover";
import { prepareTrack } from "./prepareTrack";
import { rangeOf } from "./rangeOf";
import { sampleMeasure } from "./sampleMeasure";
import { sourceOpen } from "./sourceOpen";
import { speedRange } from "./speedRange";
import { stillSpan } from "./stillSpan";

/**
 * The share of one site's outline that lies on another one.
 *
 * It lies there while all its corners stay within the tolerance of the plane of the other
 * one, and it lies off while all are further away. Between two readings the common area
 * changes by at most the length of the outline times the way of its corners along the plane.
 */
export function sourceCover(
  context: IMeasureContext,
  of: IAutoMovieResolvedFrame,
  on: IAutoMovieResolvedFrame,
  interval: IAutoMovieMotionInterval,
): IMeasureSource {
  const cover = prepareCover(context.staging, of, on);
  if (typeof cover === "string") return sourceOpen("share", cover);
  const { area, arm, base, corners, frame, length, share } = cover;
  const near: number = context.staging.staging.tolerance.distance;
  const track: ITrack = prepareTrack(context, base, frame, interval);

  /** Whether the site lies on the other one over a span, or why that has no answer. */
  const lies = (span: ITrackSpan): boolean | IMeasureOpen => {
    const found = corners.map((corner) => {
      const { least, most } = heightRange(span, corner);
      return most <= near && least >= -near
        ? true
        : least > near || most < -near
          ? false
          : null;
    });
    if (found.every((one) => one === true)) return true;
    if (found.every((one) => one === false)) return false;
    const halve: boolean = found.some((one) => one === null);
    return {
      type: "open",
      missing: "a site that lies on the other one with all its corners or none",
      halve,
    };
  };
  const read = (
    second: number,
    side: AutoMovieCompilerSide,
  ): IMeasureRange | IMeasureOpen => {
    const end: ITrackEnd | IMeasureOpen = track.read(second, side);
    if ("type" in end) return end;
    const on: boolean | IMeasureOpen = lies(stillSpan(end));
    if (typeof on !== "boolean") return on;
    const value: number = on ? share(end) : 0;
    return rangeOf(
      { least: value, most: value, first: value, last: value },
      "proof",
    );
  };
  return {
    unit: "share",
    cuts: track.cuts,
    enclose: (start, end) => {
      const span: ITrackSpan | IMeasureOpen = track.span(start, end);
      if ("type" in span) return span;
      if (span.speed === Infinity || span.turning === Infinity)
        return sampleMeasure(read, start, end, null);
      const on: boolean | IMeasureOpen = lies(span);
      if (typeof on !== "boolean") return on;
      if (!on)
        return rangeOf({ least: 0, most: 0, first: 0, last: 0 }, "proof");
      const [first, last] = [share(span.begin), share(span.end)];
      const [least, most] = speedRange(
        first,
        last,
        (length * (span.speed + arm * span.turning) * span.seconds) / area,
      );
      return rangeOf(
        { least: Math.max(0, least), most: Math.min(1, most), first, last },
        "proof",
      );
    },
    read,
  };
}
