import { AutoMovieGeometryRotationOperations } from "@automovie/geometry";
import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { IMeasureOpen } from "../motion-measuring/IMeasureOpen";
import type { IMeasureRange } from "../motion-measuring/IMeasureRange";
import type { IMeasureSource } from "../motion-measuring/IMeasureSource";
import type { ITrack } from "../motion-measuring/ITrack";
import type { ITrackEnd } from "../motion-measuring/ITrackEnd";
import type { ITrackSpan } from "../motion-measuring/ITrackSpan";
import { encloseAttitude } from "../motion-measuring/encloseAttitude";
import { instantRange } from "../motion-measuring/instantRange";
import { rangeOf } from "../motion-measuring/rangeOf";
import { sampleMeasure } from "../motion-measuring/sampleMeasure";
import { stillSpan } from "../motion-measuring/stillSpan";

/** The whole turn between two attitudes, in degrees. Where nothing bounds it, it is read at instants alone. */
export function sourceAttitude(track: ITrack): IMeasureSource {
  const { RAD2DEG } = AutoMovieGeometryRotationOperations;
  const read = (
    second: number,
    side: AutoMovieCompilerSide,
  ): IMeasureRange | IMeasureOpen => {
    const end: ITrackEnd | IMeasureOpen = track.read(second, side);
    return "type" in end
      ? end
      : instantRange(encloseAttitude(stillSpan(end)).first * RAD2DEG);
  };
  return {
    unit: "deg",
    cuts: track.cuts,
    enclose: (start, end, before) => {
      const span: ITrackSpan | IMeasureOpen = track.span(start, end);
      if ("type" in span) return span;
      return span.turning < Infinity
        ? rangeOf(encloseAttitude(span), "proof", RAD2DEG)
        : sampleMeasure(read, start, end, before);
    },
    read,
  };
}
