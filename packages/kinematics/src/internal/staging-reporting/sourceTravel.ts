import { AutoMovieGeometryRotationOperations } from "@automovie/geometry";
import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { IEnclosed } from "../motion-measuring/IEnclosed";
import type { IMeasureOpen } from "../motion-measuring/IMeasureOpen";
import type { IMeasureRange } from "../motion-measuring/IMeasureRange";
import type { IMeasureSource } from "../motion-measuring/IMeasureSource";
import type { ITrack } from "../motion-measuring/ITrack";
import type { ITrackSpan } from "../motion-measuring/ITrackSpan";
import { rangeOf } from "../motion-measuring/rangeOf";
import { encloseGain } from "./encloseGain";
import { encloseRoll } from "./encloseRoll";
import { encloseUpright } from "./encloseUpright";

/**
 * How a frame travels as seen from another one: by how much its speed grows, how it turns about
 * `+Y` of the other one and how that changes, or how it turns about its way.
 *
 * At one instant it is bounded over the shortest span beside it. Where nothing bounds the
 * movement between two instants, as between several frames that move apart, it is read there
 * alone and says so.
 *
 * @param shortest Seconds of that shortest span.
 */
export function sourceTravel(
  track: ITrack,
  of: "gain" | "turn" | "turnGain" | "roll",
  shortest: number,
): IMeasureSource {
  const read = (span: ITrackSpan): IEnclosed => {
    if (of === "gain") return encloseGain(span);
    return of === "roll"
      ? encloseRoll(span)
      : encloseUpright(span, of === "turn" ? 1 : 2);
  };
  const factor: number = of === "gain"
    ? 1
    : AutoMovieGeometryRotationOperations.RAD2DEG;
  const isBounded = ({ axesErrors, placeErrors }: ITrackSpan): boolean =>
    (of === "gain" ? placeErrors[2] : of === "turnGain" ? axesErrors[2] : of === "turn" ? axesErrors[1] : placeErrors[1] + axesErrors[1]) <
      Infinity;
  const enclose = (
    start: number,
    end: number,
  ): IMeasureRange | IMeasureOpen => {
    const span: ITrackSpan | IMeasureOpen = track.span(start, end);
    if ("type" in span) return span;
    if (isBounded(span)) return rangeOf(read(span), "proof", factor);
    if (of === "gain" || of === "turnGain")
      return { type: "open", missing: "a bound of the acceleration of what bears it", halve: false };
    const { first, last }: IEnclosed = read({
      ...span,
      axesErrors: [0, 0, 0],
      placeErrors: [0, 0, 0],
    });
    const middle: ITrackSpan | IMeasureOpen = track.span(
      start,
      start + (end - start) / 2,
    );
    if ("type" in middle) return middle;
    const half: number = read({
      ...middle,
      axesErrors: [0, 0, 0],
      placeErrors: [0, 0, 0],
    }).last;
    const values: readonly number[] = [first, half, last];
    return {
      ...rangeOf({ least: Math.min(...values), most: Math.max(...values), first, last }, "samples", factor),
      bend: Math.abs(half - (first + last) / 2) * factor,
    };
  };
  return {
    unit: of === "gain" ? "m/s2" : of === "turnGain" ? "deg/s2" : "deg/s",
    cuts: track.cuts,
    enclose,
    read: (second: number, side: AutoMovieCompilerSide) => {
      const beside: IMeasureRange | IMeasureOpen = side === "right"
        ? enclose(second, second + shortest)
        : enclose(second - shortest, second);
      if (beside.type === "open") return beside;
      const value: number = side === "right" ? beside.first : beside.last;
      return {
        ...beside,
        least: value,
        most: value,
        first: value,
        last: value,
        bend: 0,
      };
    },
  };
}
