import type {
  AutoMovieStagingUnit,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
} from "@automovie/interface";

import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureRange } from "./IMeasureRange";
import type { IMeasureSource } from "./IMeasureSource";
import type { ITrack } from "./ITrack";
import { prepareTrack } from "./prepareTrack";
import { prepareCoveredWay } from "./prepareCoveredWay";
import { rangeOf } from "./rangeOf";
import { slideSpan } from "./slideSpan";
import { sourceOpen } from "./sourceOpen";

/**
 * The way that the origin of a frame has covered in another one since a moment, or how fast it
 * goes there.
 *
 * Before the moment both are 0.
 *
 * @param since Number of the moment.
 * @param resolution Metres to which the whole way is asked.
 * @param shortest Seconds below which nothing is halved.
 */
export function sourceTravel(
  context: IMeasureContext,
  frame: IAutoMovieResolvedFrame,
  seen: IAutoMovieResolvedFrame,
  since: number,
  order: 0 | 1,
  unit: AutoMovieStagingUnit,
  interval: IAutoMovieMotionInterval,
  resolution: number,
  shortest: number,
): IMeasureSource {
  const stated: number = context.schedule.seconds[since]!;
  if (Number.isNaN(stated))
    return sourceOpen(unit, "the moment from which the way counts");
  const begun: number = Math.max(stated, context.motion.interval.start);
  if (begun >= interval.end)
    return { unit, cuts: [], enclose: () => STILL, read: () => STILL };

  const track: ITrack = prepareTrack(context, seen, frame, {
    start: begun,
    end: interval.end,
  });
  const wayAt = prepareCoveredWay(
    track,
    begun,
    interval.end,
    AXES,
    resolution,
    shortest,
  );
  return {
    unit,
    cuts: [begun, ...track.cuts],
    enclose: (start, end) => {
      if (end <= begun) return STILL;
      if (order === 1) {
        const span = track.span(start, end);
        if ("type" in span) return span;
        const [first, last, least, most] = slideSpan(span, AXES).speeds;
        return most < Infinity
          ? rangeOf({ least, most, first, last }, "proof")
          : { type: "open", missing: "a bound of the speed of these frames", halve: false };
      }
      const from = wayAt(start);
      if ("type" in from) return from;
      const to = wayAt(end);
      if ("type" in to) return to;
      // A way never gets shorter, so its ends bound it.
      return rangeOf(
        {
          least: from.least,
          most: to.most,
          first: (from.least + from.most) / 2,
          last: (to.least + to.most) / 2,
        },
        to.proven ? "proof" : "samples",
      );
    },
    read: (second, side) => {
      if (second < begun || (second === begun && side === "left")) return STILL;
      if (order === 1) {
        const end = track.read(second, side);
        if ("type" in end) return end;
        const speed: number = Math.sqrt(
          end.placeRate.reduce((sum, rate) => sum + rate ** 2, 0),
        );
        return rangeOf(
          { least: speed, most: speed, first: speed, last: speed },
          "proof",
        );
      }
      const way = wayAt(second);
      if ("type" in way) return way;
      const { least, most, proven } = way;
      const value: number = (least + most) / 2;
      return rangeOf(
        { least, most, first: value, last: value },
        proven ? "proof" : "samples",
      );
    },
  };
}

/** A way counts along all three axes. */
const AXES: readonly number[] = [0, 1, 2];

const STILL: IMeasureRange = rangeOf(
  { least: 0, most: 0, first: 0, last: 0 },
  "proof",
);
