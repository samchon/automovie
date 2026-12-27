import type {
  AutoMovieStagingUnit,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
} from "@automovie/interface";

import type { IMeasureReader } from "../motion-measuring/IMeasureReader";
import type { IMeasureSource } from "../motion-measuring/IMeasureSource";
import type { ITrack } from "../motion-measuring/ITrack";
import type { prepareBearingMeasure } from "../motion-measuring/prepareBearingMeasure";
import { prepareTrack } from "../motion-measuring/prepareTrack";
import { sourceMeasure } from "../motion-measuring/sourceMeasure";
import { sourcePower } from "../motion-measuring/sourcePower";
import type { IAskedLimit } from "./IAskedLimit";
import type { IReportBasis } from "./IReportBasis";
import { askLimit } from "./askLimit";
import { askWithin } from "./askWithin";
import { findSupports } from "./findSupports";
import { linkFrame } from "./linkFrame";
import { shareSamples } from "./shareSamples";
import { sourceLess } from "./sourceLess";
import { sourceParts } from "./sourceParts";
import { sourceTravel } from "./sourceTravel";

/** Share of a limit to which a measure is read where nothing bounds it between two instants. */
const READ: number = 1 / 1000;

/**
 * What a rig states of the links that its ends bear: how fast they go, speed up, brake, turn
 * and roll, and which power all joints have together.
 *
 * A link is seen from what bears it, so what stands on something that moves has the speed over
 * it. While nothing bears the body its own means change neither its way nor its turning, so
 * only its power is asked then.
 *
 * @param stated Seconds in which the author stated what a meeting does, so that forces are not
 * asked.
 * @param measure Reads what the contacts bear.
 */
export function carrierLimits(
  { context, masses }: IReportBasis,
  number: number,
  stated: readonly IAutoMovieMotionInterval[],
  measure?: ReturnType<typeof prepareBearingMeasure>,
): readonly IAskedLimit[] {
  const { motion, staging } = context;
  const { rig } = staging.bodies[number]!;
  const shortest: number = staging.staging.tolerance.time;
  const flights: readonly IAutoMovieMotionInterval[] = masses
    .filter(({ bodies, load }) => load === null && bodies.includes(number))
    .map(({ interval }) => interval);
  return rig.carriers.flatMap((carrier, index) => {
    const own = rig.rig.carriers![index]!;
    const link: IAutoMovieResolvedFrameFixed = linkFrame(number, carrier.link);
    const known: Map<string, readonly IBorne[]> = new Map();
    // All limits of the link see it over the same times from the same supports.
    const borneOver = (
      interval: IAutoMovieMotionInterval,
    ): readonly IBorne[] => {
      const key: string = `${interval.start} ${interval.end}`;
      let parts: readonly IBorne[] | undefined = known.get(key);
      if (parts === undefined) {
        parts = findSupports(motion, number, carrier, interval).map(prepareBorne);
        known.set(key, parts);
      }
      return parts;
    };
    const prepareBorne = (
      { frame, interval }: ReturnType<typeof findSupports>[number],
    ): IBorne => {
      const tracks: ITrack[] = [];
      const track = (
        index: number,
        from: IAutoMovieResolvedFrame,
        to: IAutoMovieResolvedFrame,
      ): ITrack => {
        tracks[index] ??= shareSamples(prepareTrack(context, from, to, interval));
        return tracks[index];
      };
      return {
        support: frame,
        interval,
        seen: () => track(0, frame, link),
        upright: () => track(1, linkFrame(-1, -1), link),
        ground: () => track(2, linkFrame(-1, -1), frame),
      };
    };
    const ask = (
      field: string,
      limit: number | undefined,
      unit: AutoMovieStagingUnit,
      [least, most]: readonly [number, number],
      read: (borne: IBorne, resolution: number) => IMeasureSource,
    ): readonly IAskedLimit[] =>
      limit === undefined
        ? []
        : [{
            ...askLimit(own.link, field, limit, unit, (interval) => {
              const source: IMeasureSource = sourceParts(
                borneOver(interval).map((borne) => ({ interval: borne.interval, source: read(borne, READ * limit) })),
              );
              return [askWithin(source, least * limit, most * limit, 0, READ * limit)];
            }),
            without: flights,
          }];
    const travel = (of: "gain" | "roll") => (
      { seen }: IBorne,
    ): IMeasureSource =>
      sourceTravel(seen(), of, shortest);
    // The vertical is that of the world, whatever turns below the link.
    const upright = (of: "turn" | "turnGain") => (
      borne: IBorne,
    ): IMeasureSource => {
      const { support } = borne;
      const own: IMeasureSource = sourceTravel(borne.upright(), of, shortest);
      return support.type === "fixed" && support.body < 0
        ? own
        : sourceLess(own, sourceTravel(borne.ground(), of, shortest));
    };
    const speed = (
      { interval, support }: IBorne,
      resolution: number,
    ): IMeasureSource => {
      const reader: IMeasureReader = { type: "speed", from: support, to: link, turning: false, want: { x: 0, y: 0, z: 0 } };
      return sourceMeasure(context, reader, interval, null, resolution)!;
    };
    const { acceleration, braking, power, roll, speed: fastest, turn, turnAcceleration } = own;
    return [
      ...ask("speed", fastest, "m/s", [-Infinity, 1], speed),
      ...ask("acceleration", acceleration, "m/s2", [-Infinity, 1], travel("gain")),
      ...ask("braking", braking, "m/s2", [-1, Infinity], travel("gain")),
      ...ask("turn", turn, "deg/s", [-1, 1], upright("turn")),
      ...ask("turnAcceleration", turnAcceleration, "deg/s2", [-1, 1], upright("turnGain")),
      ...ask("roll", roll, "deg/s", [-1, 1], travel("roll")),
      ...(power === undefined
        ? []
        : [{ ...askLimit(own.link, "power", power, "W", (interval) => [askWithin(sourcePower(context, number, interval, measure), -Infinity, power, 0, READ * power)]), without: stated }]),
    ];
  });
}

/** A link over a time in which the same things bear it. Each track is prepared when a limit asks for it. */
interface IBorne {
  readonly support: IAutoMovieResolvedFrame;
  readonly interval: IAutoMovieMotionInterval;

  /** The link as seen from its support. */
  readonly seen: () => ITrack;

  /** The link as seen from the world. */
  readonly upright: () => ITrack;

  /** The support as seen from the world. */
  readonly ground: () => ITrack;
}
