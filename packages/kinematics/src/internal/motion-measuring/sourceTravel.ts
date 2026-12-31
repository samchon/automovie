import type {
  AutoMovieStagingUnit,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
} from "@automovie/interface";

import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureRange } from "./IMeasureRange";
import type { IMeasureSource } from "./IMeasureSource";
import type { ITrack } from "./ITrack";
import type { ITrackEnd } from "./ITrackEnd";
import { instantRange } from "./instantRange";
import { prepareTrack } from "./prepareTrack";
import { sourceOpen } from "./sourceOpen";
import { sourceWay } from "./sourceWay";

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
  sharedTrack?: ITrack,
): IMeasureSource {
  const stated: number | undefined = context.schedule.seconds[since];
  if (stated === undefined)
    return sourceOpen(unit, "the moment from which the way counts");
  const begun: number = Math.max(stated, context.motion.interval.start);
  if (begun >= interval.end)
    return { unit, cuts: [], enclose: () => STILL, read: () => STILL };

  const track: ITrack = sharedTrack ?? prepareTrack(context, seen, frame, {
    start: begun,
    end: interval.end,
  });
  const way: IMeasureSource = sourceWay({
    speed: (second, side) => {
      const end: ITrackEnd | IMeasureOpen = track.read(second, side);
      return "type" in end
        ? end
        : Math.sqrt(end.placeRate.reduce((sum, rate) => sum + rate * rate, 0));
    },
    absent: () => null,
    order,
    unit,
    begun,
    ended: interval.end,
    edges: track.cuts,
    resolution,
    shortest,
  });
  return {
    ...way,
    enclose: (start, end, before) => (end <= begun
      ? STILL
      : way.enclose(start, end, before)),
    read: (second, side) =>
      second < begun || (second === begun && side === "left")
        ? STILL
        : way.read(second, side),
  };
}

const STILL: IMeasureRange = instantRange(0);
