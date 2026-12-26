import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieStagingUnit,
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieStagedBody,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import { coordinateAllowance } from "../least-work/coordinateAllowance";
import { rateAllowance } from "../least-work/rateAllowance";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { coordinateCubic } from "../motion-measuring/coordinateCubic";
import { coordinateKnots } from "../motion-measuring/coordinateKnots";
import { nameCoordinate } from "../motion-measuring/nameCoordinate";
import { rateUnit } from "../motion-measuring/rateUnit";
import { sourceCoordinate } from "../motion-measuring/sourceCoordinate";
import type { IAskedLimit } from "./IAskedLimit";
import { askLimit } from "./askLimit";
import { askWithin } from "./askWithin";
import { sourceRows } from "./sourceRows";
import { statedRates } from "./statedRates";

/**
 * The range, the speed and the acceleration that a rig states for each of its coordinates.
 *
 * A coordinate is one cubic between two knots, so its extremes and those of its rates are
 * exact, and no instant is searched. A speed or an acceleration may pass its limit by what the
 * tolerance of time takes away in its phase, as the solve lets it.
 */
export function coordinateLimits(
  context: IMeasureContext,
  number: number,
): readonly IAskedLimit[] {
  const { motion, schedule: { phases }, staging } = context;
  const { rig } = staging.bodies[number]!;
  const cuts: readonly number[] = phases.flatMap(({ interval: { start, end } }) => [start, end]);
  return rig.coordinates.flatMap((
    { by, least, most, unit },
    coordinate,
  ) => {
    const part: string = nameCoordinate(rig, coordinate);
    const near: number = coordinateAllowance(rig, coordinate, staging.staging.tolerance);
    const use: IAutoMovieResolvedCoordinateUse = { body: number, coordinates: Int32Array.of(coordinate), shares: null };
    const asked: IAskedLimit[] = [];
    const bounds: readonly IBounds[] = boundOrders(motion, motion.bodies[number]!, coordinate);
    if (least > -Infinity)
      asked.push({
        ...askLimit(part, "range", least, unit, (interval) => [askWithin(sourceCoordinate(motion, use, interval, 0, unit), least, Infinity, near)]),
        kept: bounds[0]!.least >= least,
      });
    if (most < Infinity)
      asked.push({
        ...askLimit(part, "range", most, unit, (interval) => [askWithin(sourceCoordinate(motion, use, interval, 0, unit), -Infinity, most, near)]),
        kept: bounds[0]!.greatest <= most,
      });
    if (by)
      for (
        const [field, value, column, low, high] of
        [["rangeBy.least", least, 1, 0, Infinity], ["rangeBy.most", most, 2, -Infinity, 0]] as const
      )
        asked.push(askLimit(part, field, value, unit, (interval) => [
          askWithin(sourceRows(context, number, coordinate, by.coordinate, by.rows, 3, column, interval), low, high, near),
        ]));
    if (motion.bodies[number]!.coordinates[coordinate]! < 0) return asked;

    const { acceleration, speed } = statedRates(rig, coordinate);
    for (
      const [field, value, order] of
      [["speed", speed, 1], ["acceleration", acceleration, 2]] as const
    ) {
      if (value === undefined) continue;
      // The contract has no unit for a rate of anything but metres and degrees.
      const rate: AutoMovieStagingUnit = rateUnit(unit, order) ?? "1";
      asked.push({
        ...askLimit(part, field, value, rate, (interval) => [askWithin(
          sourceCoordinate(motion, use, interval, order, rate), -value, value, rateAllowance(phases, interval, value, order, staging.staging.tolerance.time),
        )]),
        cuts,
        kept: bounds[order]!.least >= -value && bounds[order]!.greatest <= value,
      });
    }
    return asked;
  });
}

/** Bound a coordinate, its speed and its acceleration over a whole motion in one walk over its pieces. */
function boundOrders(
  motion: IAutoMovieStagedMotion,
  body: IAutoMovieStagedBody,
  coordinate: number,
): readonly IBounds[] {
  const { start, end } = motion.interval;
  const knots: readonly number[] = [start, ...[...new Set(coordinateKnots(motion, body, [coordinate], motion.interval))].sort((a, b) => a - b), end];
  const bounds: IBounds[] = [0, 1, 2].map(() => ({ least: Infinity, greatest: -Infinity }));
  for (let index: number = 1; index < knots.length; ++index) {
    const cubic: Float64Array = coordinateCubic(motion, body, coordinate, knots[index - 1]!);
    for (const order of [0, 1, 2] as const) {
      const { least, greatest } = AutoMovieGeometryCubicPieceOperations.cubicRange(cubic, 0, 0, knots[index]! - knots[index - 1]!, order);
      const own: IBounds = bounds[order]!;
      own.least = Math.min(own.least, least);
      own.greatest = Math.max(own.greatest, greatest);
    }
  }
  return bounds;
}

/** What a value never leaves. */
interface IBounds {
  least: number;
  greatest: number;
}
