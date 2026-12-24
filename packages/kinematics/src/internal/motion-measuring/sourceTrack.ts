import type {
  AutoMovieCompilerSide,
  AutoMovieStagingUnit,
} from "@automovie/interface";

import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureRange } from "./IMeasureRange";
import type { IMeasureSource } from "./IMeasureSource";
import type { ITrack } from "./ITrack";
import type { ITrackEnd } from "./ITrackEnd";
import type { ITrackReader } from "./ITrackReader";
import type { ITrackSpan } from "./ITrackSpan";
import { encloseTrack } from "./encloseTrack";
import { sampleMeasure } from "./sampleMeasure";
import { stillSpan } from "./stillSpan";

/**
 * A distance, an angle, a direction or a speed between two frames, or a rate of it.
 *
 * Where no bound of the motion exists the measure is read at instants alone and says so.
 * A second rate has no reading. At one instant it is bounded over the shortest span
 * beside it.
 *
 * @param near The values that are asked for at the begin, or `null`.
 * @param shortest Seconds of that shortest span.
 */
export function sourceTrack(
  track: ITrack,
  reader: ITrackReader,
  order: 0 | 1 | 2,
  unit: AutoMovieStagingUnit,
  near: readonly [number, number] | null,
  shortest: number,
): IMeasureSource {
  const read = (
    second: number,
    side: AutoMovieCompilerSide,
    before: IMeasureRange | null,
  ): IMeasureRange | IMeasureOpen => {
    if (order === 2) {
      const span: ITrackSpan | IMeasureOpen =
        side === "right"
          ? track.span(second, second + shortest)
          : track.span(second - shortest, second);
      return "type" in span
        ? span
        : encloseTrack(span, reader, order, before, near);
    }
    const end: ITrackEnd | IMeasureOpen = track.read(second, side);
    if ("type" in end) return end;
    const value = encloseTrack(stillSpan(end), reader, order, before, near);
    return value.type === "open"
      ? value
      : { ...value, least: value.first, most: value.first, last: value.first };
  };
  return {
    unit,
    cuts: track.cuts,
    enclose: (start, end, before) => {
      const span: ITrackSpan | IMeasureOpen = track.span(start, end);
      if ("type" in span) return span;
      if (isBounded(span, reader, order))
        return encloseTrack(span, reader, order, before, near);
      if (order === 2)
        return { type: "open", missing: "a bound of the acceleration of this frame", halve: false };
      return sampleMeasure(read, start, end, before);
    },
    read: (second, side) => read(second, side, null),
  };
}

/** Whether the bounds of a span are enough for a measure. A value needs the speed alone, a rate the fourth one. */
function isBounded(
  span: ITrackSpan,
  reader: ITrackReader,
  order: 0 | 1 | 2,
): boolean {
  if (reader.type === "speed")
    return !reader.turning &&
    span.placeErrors[1] < Infinity;
  const turns: boolean = reader.type === "angle" ||
    (reader.type === "direction" &&
    reader.direction.startsWith("turn"));
  if (order === 0) return (turns ? span.turning : span.speed) < Infinity;
  return (turns ? span.axesErrors : span.placeErrors)[order] < Infinity;
}
