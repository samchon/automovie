import type {
  AutoMovieCompilerSide,
  AutoMovieStagingUnit,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrameFixed,
} from "@automovie/interface";

import type { IEnclosed } from "./IEnclosed";
import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureRange } from "./IMeasureRange";
import type { IMeasureReader } from "./IMeasureReader";
import type { IMeasureSource } from "./IMeasureSource";
import type { ISurfacePoints } from "./ISurfacePoints";
import type { ITrack } from "./ITrack";
import type { ITrackSpan } from "./ITrackSpan";
import { anchorFrame } from "./anchorFrame";
import { flipTrack } from "./flipTrack";
import { discRange } from "./discRange";
import { heightRange } from "./heightRange";
import { pointSurface } from "./pointSurface";
import { prepareTrack } from "./prepareTrack";
import { rangeOf } from "./rangeOf";
import { sampleMeasure } from "./sampleMeasure";
import { sourceOpen } from "./sourceOpen";
import { sourceRound } from "./sourceRound";
import { sourceTrack } from "./sourceTrack";
import { stillSpan } from "./stillSpan";

/**
 * One direction of a relation whose surfaces meet.
 *
 * `y` is the least height of one surface over the plane of the other one, which has to be
 * flat, less its radius. `x` and `z` are how far the surfaces have slid since the relation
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
  const track = (a: typeof from, b: typeof to): ITrack => prepareTrack(context, a, b, interval);
  if (direction.startsWith("turn")) return sourceTrack(flipTrack(track(from, to)), reader, order, unit, near, shortest);

  const [a, b]: readonly (IAutoMovieResolvedFrameFixed | null)[] = [anchorFrame(from), anchorFrame(to)];
  const surface = (frame: IAutoMovieResolvedFrameFixed | null | undefined): ISurfacePoints | null =>
    frame && frame.body >= 0 ? pointSurface(context.staging.bodies[frame.body]!.rig, frame) : null;
  const [own, other] = [surface(a), surface(b)];
  if (!own || !other) return sourceOpen(unit, "surface of a site of the relation");
  if (!own.flat && !other.flat) return sourceOpen(unit, "surface that is flat on one side of the relation");
  if (direction !== "y") {
    if (!own.flat || !other.flat) {
      if (order > 1 || direction !== "x" && direction !== "z") return sourceOpen(unit, "a second rate of a slip");
      const pair = own.flat ? { flat: from, round: to, surface: other, first: false } : { flat: to, round: from, surface: own, first: true };
      const whole: IAutoMovieMotionInterval = { start: context.schedule.seconds[reader.surfaces]!, end: interval.end };
      return sourceRound(context, pair, () => null, direction, order === 0 ? 0 : 1, unit, whole, resolution, shortest);
    }
    const plain: IMeasureSource = sourceTrack(track(from, to), reader, order, unit, near, shortest);
    if (order > 0) return plain;
    const begun: IMeasureRange | IMeasureOpen = plain.read(context.schedule.seconds[reader.surfaces]!, "right");
    if (begun.type === "open") return { ...plain, enclose: () => begun, read: () => begun };
    const less = (value: IMeasureRange | IMeasureOpen): IMeasureRange | IMeasureOpen =>
      value.type === "open" ? value : { ...value, ...rangeOf(value, value.by, 1, -begun.first), bend: value.bend };
    return { ...plain, enclose: (start, end) => less(plain.enclose(start, end, null)), read: (second, side) => less(plain.read(second, side)) };
  }

  if (order > 0) return sourceOpen(unit, "rate of the distance of two surfaces");
  const [plane, points]: readonly [ITrack, ISurfacePoints] = own.flat ? [track(from, to), other] : [track(to, from), own];
  const height = (span: ITrackSpan): IEnclosed => {
    const all: readonly IEnclosed[] = points.points.map((point) => heightRange(span, point));
    const rim: IEnclosed = discRange(span, points.disc);
    const least = (key: keyof IEnclosed, below: number): number => Math.min(...all.map((one) => one[key])) - points.radius - below;
    return { least: least("least", rim.most), most: least("most", rim.least), first: least("first", rim.first), last: least("last", rim.last) };
  };
  const read = (second: number, side: AutoMovieCompilerSide): IMeasureRange | IMeasureOpen => {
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
      return found.most - found.least < Infinity ? rangeOf(found, "proof") : sampleMeasure(read, start, end, null);
    },
    read,
  };
}
