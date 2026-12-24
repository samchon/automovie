import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedSet,
} from "@automovie/interface";

import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureRange } from "./IMeasureRange";
import type { IMeasureSource } from "./IMeasureSource";
import type { ITrackEnd } from "./ITrackEnd";
import { prepareTrack } from "./prepareTrack";
import { prepareVolume } from "./prepareVolume";
import { rangeOf } from "./rangeOf";
import { sampleMeasure } from "./sampleMeasure";
import { sourceOpen } from "./sourceOpen";
import { speedRange } from "./speedRange";

/**
 * The volume of a solid, or of the solids of one link, that lies below the XZ plane of a
 * frame.
 *
 * Between two readings it changes by at most half of the surface times the way of its
 * points toward the plane, because a flat cut is never larger than the surface on either
 * side of it.
 */
export function sourceVolume(
  context: IMeasureContext,
  of: IAutoMovieResolvedSet,
  plane: IAutoMovieResolvedFrame,
  interval: IAutoMovieMotionInterval,
): IMeasureSource {
  const prepared = prepareVolume(context.staging, of);
  if (typeof prepared === "string") return sourceOpen("m3", prepared);
  const parts = prepared.map(({ frame, ...part }) => ({
    ...part,
    track: prepareTrack(context, plane, frame, interval),
  }));
  const mean = ([least, most]: readonly [number, number]): number => (least +
    most) /
    2;
  const read = (
    second: number,
    side: AutoMovieCompilerSide,
  ): IMeasureRange | IMeasureOpen => {
    let [least, most]: [number, number] = [0, 0];
    for (const { track, below } of parts) {
      const end: ITrackEnd | IMeasureOpen = track.read(second, side);
      if ("type" in end) return end;
      const one = below(end);
      [least, most] = [least + one[0], most + one[1]];
    }
    const value: number = mean([least, most]);
    return rangeOf({ least, most, first: value, last: value }, "proof");
  };
  return {
    unit: "m3",
    cuts: parts.flatMap(({ track }) => track.cuts),
    enclose: (start, end) => {
      const sum = { least: 0, most: 0, first: 0, last: 0 };
      for (const { track, solid, below } of parts) {
        const span = track.span(start, end);
        if ("type" in span) return span;
        const [from, to] = [below(span.begin), below(span.end)];
        const travel: number = (solid.surface / 2) * (span.speed + solid.arm * span.turning) * span.seconds;
        sum.least += Math.max(0, speedRange(from[0], to[0], travel)[0]);
        sum.most += Math.min(solid.whole[1], speedRange(from[1], to[1], travel)[1]);
        sum.first += mean(from);
        sum.last += mean(to);
        if (!(travel < Infinity)) return sampleMeasure(read, start, end, null);
      }
      return rangeOf(sum, "proof");
    },
    read,
  };
}
