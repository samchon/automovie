import type {
  AutoMovieCompilerSide,
  AutoMovieStagingUnit,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

import { pairSurfaces } from "../surface-touch/pairSurfaces";
import type { IEnclosed } from "./IEnclosed";
import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureRange } from "./IMeasureRange";
import type { IMeasureReader } from "./IMeasureReader";
import type { IMeasureSource } from "./IMeasureSource";
import type { ISurfacePoints } from "./ISurfacePoints";
import type { ITrack } from "./ITrack";
import type { ITrackSpan } from "./ITrackSpan";
import { discRange } from "./discRange";
import { flipTrack } from "./flipTrack";
import { heightRange } from "./heightRange";
import { prepareTrack } from "./prepareTrack";
import { rangeOf } from "./rangeOf";
import { sampleMeasure } from "./sampleMeasure";
import { seeRound } from "./seeRound";
import { sourceGap } from "./sourceGap";
import { sourceOpen } from "./sourceOpen";
import { sourceRound } from "./sourceRound";
import { sourceTrack } from "./sourceTrack";
import { stillSpan } from "./stillSpan";

/**
 * One direction of a relation whose surfaces meet.
 *
 * `y` is the least height of one surface over the plane of a flat one, less its radius, or the
 * distance of both where none is flat. `x` and `z` are how far the surfaces have slid since the relation
 * began. A round one that rolls along them has a way on both surfaces, so its slip is the
 * sum of what the bodies' own points pass each other at the touch. A turn is that of the
 * frames, the second one after half a turn about its own `+X`.
 *
 * @param near The values that are asked for at the begin, or `null`.
 * @param resolution Metres to which a slip is asked.
 */
export function sourceSurfaces(
  context: IMeasureContext,
  reader: Extract<IMeasureReader, { readonly type: "direction" }>,
  order: 0 | 1 | 2,
  unit: AutoMovieStagingUnit,
  interval: IAutoMovieMotionInterval,
  near: readonly [number, number] | null,
  resolution: number,
  shortest: number,
): IMeasureSource {
  const { from, to, direction } = reader;
  const track = (a: typeof from, b: typeof to): ITrack => prepareTrack(
    context,
    a,
    b,
    interval,
  );
  if (direction.startsWith("turn"))
    return sourceTrack(flipTrack(track(from, to)), reader, order, unit, near, shortest);

  const both: ReturnType<typeof pairSurfaces> = pairSurfaces(
    context.staging,
    from,
    to,
  );
  if (both.type === "none")
    return sourceOpen(unit, "surface of a site of the relation");
  if (both.type === "grounds")
    return sourceOpen(unit, "side of the relation that is no ground");
  const pair: ReturnType<typeof seeRound> = seeRound(context, from, to);
  if (pair !== null && "type" in pair) return sourceOpen(unit, pair.missing);
  if (direction !== "y") {
    if (pair !== null) {
      if (order > 1 || direction !== "x" && direction !== "z")
        return sourceOpen(unit, "a second rate of a slip");
      const whole: IAutoMovieMotionInterval = {
        start: context.schedule.seconds[reader.surfaces]!,
        end: interval.end,
      };
      return sourceRound(
        context,
        pair,
        () => null,
        direction,
        order === 0 ? 0 : 1,
        unit,
        whole,
        resolution,
        shortest,
      );
    }
    const plain: IMeasureSource = sourceTrack(
      track(from, to),
      reader,
      order,
      unit,
      near,
      shortest,
    );
    if (order > 0) return plain;
    const begun: IMeasureRange | IMeasureOpen = plain.read(
      context.schedule.seconds[reader.surfaces]!,
      "right",
    );
    if (begun.type === "open")
      return { ...plain, enclose: () => begun, read: () => begun };
    const less = (
      value: IMeasureRange | IMeasureOpen,
    ): IMeasureRange | IMeasureOpen =>
      value.type === "open"
        ? value
        : {
            ...value,
            ...rangeOf(value, value.by, 1, -begun.first),
            bend: value.bend,
          };
    return {
      ...plain,
      enclose: (start, end) => less(plain.enclose(start, end, null)),
      read: (second, side) => less(plain.read(second, side)),
    };
  }

  if (order > 0)
    return sourceOpen(unit, "rate of the distance of two surfaces");
  const [plane, points]: readonly [ITrack, ISurfacePoints] = both.type === "round" && both.first
    ? [track(to, from), both.over]
    : [track(from, to), both.over];
  if (pair !== null && pair.touch !== null)
    return sourceGap(plane, points, pair.touch, unit);
  const height = (span: ITrackSpan): IEnclosed => {
    const all: readonly IEnclosed[] = points.points.map((point) =>
      heightRange(span, point),
    );
    const rim: IEnclosed = discRange(span, points.disc);
    const least = (key: keyof IEnclosed, below: number): number => Math.min(...all.map((
      one,
    ) => one[key])) -
      points.radius -
      below;
    return {
      least: least("least", rim.most),
      most: least("most", rim.least),
      first: least("first", rim.first),
      last: least("last", rim.last),
    };
  };
  const read = (
    second: number,
    side: AutoMovieCompilerSide,
  ): IMeasureRange | IMeasureOpen => {
    const end = plane.read(second, side);
    return "type" in end ? end : rangeOf(height(stillSpan(end)), "proof");
  };
  return {
    unit,
    cuts: plane.cuts,
    enclose: (start, end) => {
      const span = plane.span(start, end);
      if ("type" in span) return span;
      const found: IEnclosed = height(span);
      return found.most - found.least < Infinity
        ? rangeOf(found, "proof")
        : sampleMeasure(read, start, end, null);
    },
    read,
  };
}
