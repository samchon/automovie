import type {
  AutoMovieStagingUnit,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

import { pairSurfaces } from "../surface-touch/pairSurfaces";
import { pinSurface } from "../surface-touch/pinSurface";
import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureRange } from "./IMeasureRange";
import type { IMeasureReader } from "./IMeasureReader";
import type { IMeasureSource } from "./IMeasureSource";
import type { ISurfacePoints } from "./ISurfacePoints";
import type { ITrack } from "./ITrack";
import type { ITrackEnd } from "./ITrackEnd";
import { flipTrack } from "./flipTrack";
import { heightOf } from "./heightOf";
import { instantRange } from "./instantRange";
import { prepareTrack } from "./prepareTrack";
import { sampleSeen } from "./sampleSeen";
import { scaleRange } from "./scaleRange";
import { seeRound } from "./seeRound";
import { sourceGap } from "./sourceGap";
import { sourceOpen } from "./sourceOpen";
import { sourceRound } from "./sourceRound";
import { sourceTrack } from "./sourceTrack";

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
  const { direction } = reader;
  const from = pinSurface(context.staging, reader.from);
  const to = pinSurface(context.staging, reader.to);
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
  const pair: ReturnType<typeof seeRound> = seeRound(context, from, to, both);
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
      value.type === "open" ? value : scaleRange(value, 1, -begun.first);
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
  return {
    unit,
    cuts: plane.cuts,
    ...sampleSeen((second, side) => {
      const end: ITrackEnd | IMeasureOpen = plane.read(second, side);
      return "type" in end ? end : instantRange(lowestOf(end, points));
    }),
  };
}

/**
 * The height of the lowest point of a surface over a plane.
 *
 * The rim of a disc goes below its middle by the radius times the sine of the angle between the axis
 * of the disc and the normal of the plane. The cosine is the upward part of the axis.
 */
function lowestOf(
  end: ITrackEnd,
  { points, radius, disc }: ISurfacePoints,
): number {
  const middle: number = Math.min(
    ...points.map((point) => heightOf(end, point)),
  );
  if (disc === null) return middle - radius;
  const cosine: number = heightOf(end, disc.axis) - end.place[1]!;
  return middle -
    radius -
    disc.radius * Math.sqrt(Math.max(0, 1 - cosine * cosine));
}
