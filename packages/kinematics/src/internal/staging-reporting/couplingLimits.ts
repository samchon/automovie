import { AutoMovieGeometryRigRoomOperations as Room } from "@automovie/geometry";
import type {
  AutoMovieStagingUnit,
  IAutoMovieResolvedCoordinateUse,
} from "@automovie/interface";

import { coordinateAllowance } from "../least-work/coordinateAllowance";
import { coordinateTolerance } from "../least-work/coordinateTolerance";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { rateUnit } from "../motion-measuring/rateUnit";
import { sourceCoordinate } from "../motion-measuring/sourceCoordinate";
import type { IAskedLimit } from "./IAskedLimit";
import { askLimit } from "./askLimit";
import { askWithin } from "./askWithin";
import { loopLimits } from "./loopLimits";
import { sourceLed } from "./sourceLed";
import { sourceRows } from "./sourceRows";
import { sourceSum } from "./sourceSum";

/**
 * What the couplings of a rig hold together.
 *
 * The difference to a sum or to a table is a cubic between two knots and two rows, so its
 * extremes are exact. That to the law of a rod or of a swing is bounded over short spans.
 */
export function couplingLimits(
  context: IMeasureContext,
  number: number,
): readonly IAskedLimit[] {
  const { motion, staging } = context;
  const { rig } = staging.bodies[number]!;
  const near = (coordinate: number): number => coordinateTolerance(
    rig,
    coordinate,
    staging.staging.tolerance,
  );
  const past = (coordinate: number): number => coordinateAllowance(
    rig,
    coordinate,
    staging.staging.tolerance,
  );
  const use = (coordinate: number): IAutoMovieResolvedCoordinateUse => ({
    body: number,
    coordinates: Int32Array.of(coordinate),
    shares: null,
  });
  const unitOf = (coordinate: number): AutoMovieStagingUnit => rig.coordinates[coordinate]!.unit;
  return rig.couplings.flatMap((
    coupling: Room.RigCoupling,
    index,
  ): readonly IAskedLimit[] => {
    const part: string = rig.rig.couplings![index]!.id;
    switch (coupling.type) {
      case "sum": {
        const { coordinates, factors, least, most } = coupling;
        // One coordinate alone may be off by its own tolerance, so the sum may by the least of them.
        const own: number = Math.min(...Array.from(coordinates, (one, term) => Math.abs(factors[term]!) * (least === most ? near : past)(one)));
        const sides: readonly (readonly [limit: number, least: number, most: number])[] =
          least === most ? [[most, least, most]] : [[least, least, Infinity], [most, -Infinity, most]];
        return sides
          .filter(([limit]) => Math.abs(limit) < Infinity)
          .map(([limit, low, high]) =>
            askLimit(part, "range", limit, unitOf(coordinates[0]!), (
              interval,
            ) => [askWithin(sourceSum(context, number, coupling, interval), low, high, own)]));
      }
      case "table": {
        const { follower, leader, rows } = coupling;
        return [
          askLimit(part, "rows", 0, unitOf(follower), (interval) => [
            askWithin(sourceRows(context, number, follower, leader, rows, 2, 1, interval), 0, 0, near(follower)),
          ]),
        ];
      }
      case "rod":
      case "swing": {
        const { follower } = coupling;
        return [
          askLimit(part, coupling.type === "rod" ? "rod" : "rows", 0, unitOf(follower), (
            interval,
          ) => [
            askWithin(sourceLed(context, number, { coupling, follower, leaders: Room.leadersOf(coupling, follower) }, interval), 0, 0, near(follower)),
          ]),
        ];
      }
      case "latch": {
        const { by, least, locked, most } = coupling;
        if (motion.bodies[number]!.coordinates[locked]! < 0) return [];
        const rate: AutoMovieStagingUnit = rateUnit(unitOf(locked), 1) ?? "1";
        // It is enough that the one frees the other or that the other stands still.
        return [{
          ...askLimit(part, "free", least > -Infinity ? least : most, unitOf(by), (
            interval,
          ) => [
            askWithin(sourceCoordinate(motion, use(by), interval, 0, unitOf(by)), least, most, past(by)),
            askWithin(sourceCoordinate(motion, use(locked), interval, 1, rate), 0, 0),
          ]),
          any: true,
        }];
      }
      case "loop":
        return loopLimits(context, number, part, coupling);
    }
  });
}
