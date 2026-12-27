import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieStagingUnit,
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieStagedBody,
} from "@automovie/interface";

import { coordinateAllowance } from "../least-work/coordinateAllowance";
import { cubicDerivative } from "../least-work/cubicDerivative";
import { keepsCubicLevel } from "../least-work/keepsCubicLevel";
import { prepareRateAllowance } from "../least-work/prepareRateAllowance";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { coordinateCubic } from "../motion-measuring/coordinateCubic";
import { coordinateKnots } from "../motion-measuring/coordinateKnots";
import { nameCoordinate } from "../motion-measuring/nameCoordinate";
import { rateUnit } from "../motion-measuring/rateUnit";
import { readCubicEvidence } from "../motion-measuring/readCubicEvidence";
import { sourceCoordinate } from "../motion-measuring/sourceCoordinate";
import type { IAskedLimit } from "./IAskedLimit";
import { askLimit } from "./askLimit";
import { askWithin } from "./askWithin";
import { clipTimes } from "./clipTimes";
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
  const allowance = prepareRateAllowance(phases, staging.staging.tolerance.time);
  const cuts: readonly number[] = phases.flatMap(
    ({ interval: { start, end } }) => [start, end],
  );
  return rig.coordinates.flatMap((
    { by, least, most, unit },
    coordinate,
  ) => {
    const part: string = nameCoordinate(rig, coordinate);
    const near: number = coordinateAllowance(rig, coordinate, staging.staging.tolerance);
    const use: IAutoMovieResolvedCoordinateUse = { body: number, coordinates: Int32Array.of(coordinate), shares: null };
    const asked: IAskedLimit[] = [];
    const { acceleration, speed } = statedRates(rig, coordinate);
    const orders: IOrder[] = [];
    if (least > -Infinity || most < Infinity) orders.push({ order: 0, least, most });
    if (motion.bodies[number]!.coordinates[coordinate]! >= 0) {
      if (speed !== undefined) orders.push({ order: 1, least: -speed, most: speed });
      if (acceleration !== undefined) orders.push({ order: 2, least: -acceleration, most: acceleration });
    }
    const bounds = orders.length === 0 ? [] : boundOrders(context, number, coordinate, unit, orders);
    if (least > -Infinity)
      asked.push({
        ...askLimit(part, "range", least, unit, (interval) => [askWithin(sourceCoordinate(motion, use, interval, 0, unit, context.ranges), least, Infinity, near)]),
        kept: bounds[0]!.lower,
      });
    if (most < Infinity)
      asked.push({
        ...askLimit(part, "range", most, unit, (interval) => [askWithin(sourceCoordinate(motion, use, interval, 0, unit, context.ranges), -Infinity, most, near)]),
        kept: bounds[0]!.upper,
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

    for (
      const [field, value, order] of
      [["speed", speed, 1], ["acceleration", acceleration, 2]] as const
    ) {
      if (value === undefined) continue;
      // The contract has no unit for a rate of anything but metres and degrees.
      const rate: AutoMovieStagingUnit = rateUnit(unit, order) ?? "1";
      asked.push({
        ...askLimit(part, field, value, rate, (interval) => [askWithin(
          sourceCoordinate(motion, use, interval, order, rate, context.ranges), -value, value, allowance(interval, value, order),
        )]),
        cuts,
        kept: bounds[order]!.lower && bounds[order]!.upper,
      });
    }
    return asked;
  });
}

/** Bound a coordinate, its speed and its acceleration over a whole motion in one walk over its pieces. */
function boundOrders(
  { motion, ranges }: IMeasureContext,
  number: number,
  coordinate: number,
  unit: AutoMovieStagingUnit,
  orders: readonly IOrder[],
): readonly IBounds[] {
  const body: IAutoMovieStagedBody = motion.bodies[number]!;
  const bounds: IBounds[] = [0, 1, 2].map(() => ({ lower: true, upper: true }));
  for (const interval of clipTimes(body.exists, motion.interval)) {
    const knots: readonly number[] = [
      interval.start,
      ...coordinateKnots(motion, body, [coordinate], interval).slice().sort((a, b) => a - b),
      interval.end,
    ];
    for (let index: number = 1; index < knots.length; ++index) {
      const at: number = knots[index - 1]!;
      const seconds: number = knots[index]! - at;
      const cubic: Float64Array = coordinateCubic(motion, body, coordinate, at);
      for (const { order, least, most } of orders) {
        const expected: AutoMovieStagingUnit = order === 0 ? unit : (rateUnit(unit, order) ?? "1");
        const raw = (ranges && readCubicEvidence(
          ranges, number, coordinate, order, expected, cubic, at, seconds,
        )) ?? AutoMovieGeometryCubicPieceOperations.cubicRange(cubic, 0, 0, seconds, order);
        const own: IBounds = bounds[order]!;
        const values: Float64Array = order === 0 ? cubic : cubicDerivative(cubic, order);
        // A rounded extreme on a boundary alone cannot certify a pass. A
        // derivative may already have rounded its highest coefficient.
        const power: number = 3 - order;
        const high: number = values[power]!;
        const tail: number = order === 0 ? 0 : order === 1 ? cubic[3]! : 2 * cubic[3]!;
        // The subtraction is exact by Sterbenz's lemma. Only a rounded
        // product needs an outward bound on the nonnegative local clock.
        const lost: number = order === 0 ? 0 : tail - (high - 2 * tail);
        if (lost < 0) values[power] = high - Math.abs(high) * Number.EPSILON;
        if (least > -Infinity)
          own.lower &&= raw.least >= least && keepsCubicLevel(values, seconds, least, "least");
        if (lost !== 0)
          values[power] = lost > 0 ? high + Math.abs(high) * Number.EPSILON : high;
        if (most < Infinity)
          own.upper &&= raw.greatest <= most && keepsCubicLevel(values, seconds, most, "most");
      }
    }
  }
  return bounds;
}

interface IOrder {
  readonly order: 0 | 1 | 2;
  readonly least: number;
  readonly most: number;
}

/** Which stated bounds all pieces have kept, before applying a tolerance. */
interface IBounds {
  lower: boolean;
  upper: boolean;
}
