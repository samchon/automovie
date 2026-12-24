import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  AutoMovieStagingUnit,
} from "@automovie/interface";

import type { IRoundTouch } from "../surface-touch/IRoundTouch";
import type { ITouchPair } from "../surface-touch/ITouchPair";
import { meetRound } from "../surface-touch/meetRound";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureRange } from "./IMeasureRange";
import type { IMeasureSource } from "./IMeasureSource";
import type { ISurfacePoints } from "./ISurfacePoints";
import type { ITrack } from "./ITrack";
import type { ITrackEnd } from "./ITrackEnd";
import { placeOfEnd } from "./placeOfEnd";
import { rangeOf } from "./rangeOf";
import { sampleMeasure } from "./sampleMeasure";
import { speedRange } from "./speedRange";

/**
 * The distance of two surfaces neither of which stands for a whole plane.
 *
 * It changes no faster than the fastest point of the upper surface, seen from the lower one,
 * so between two readings it is proven within that speed. Where two hollow bodies overlap, the
 * shortest way out may jump, and only readings tell it.
 *
 * @param track The upper frame seen from the lower one.
 */
export function sourceGap(
  track: ITrack,
  surface: ISurfacePoints,
  touch: ITouchPair,
  unit: AutoMovieStagingUnit,
): IMeasureSource {
  const { points, radius, disc } = surface;
  const reach: number = Math.max(...points.map(AutoMovieGeometryVector3.length)) +
    radius +
    (disc?.radius ??
    0);
  const meet = (end: ITrackEnd): IRoundTouch => meetRound(
    touch,
    surface,
    placeOfEnd(end),
  );
  const read = (
    second: number,
    side: AutoMovieCompilerSide,
  ): IMeasureRange | IMeasureOpen => {
    const end: ITrackEnd | IMeasureOpen = track.read(second, side);
    if ("type" in end) return end;
    const { distance }: IRoundTouch = meet(end);
    return rangeOf(
      { least: distance, most: distance, first: distance, last: distance },
      "proof",
    );
  };
  return {
    unit,
    cuts: track.cuts,
    enclose: (start, end) => {
      const span = track.span(start, end);
      if ("type" in span) return span;
      const [first, last]: readonly [IRoundTouch, IRoundTouch] = [
        meet(span.begin),
        meet(span.end),
      ];
      const fastest: number = span.speed + (reach === 0 ? 0 : span.turning * reach);
      if (!first.bounded || !last.bounded || fastest === Infinity)
        return sampleMeasure(read, start, end, null);
      const [least, most] = speedRange(
        first.distance,
        last.distance,
        fastest * span.seconds,
      );
      return rangeOf(
        { least, most, first: first.distance, last: last.distance },
        "proof",
      );
    },
    read,
  };
}
