import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type {
  AutoMovieStagingUnit,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedRig,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { ILedCoordinate } from "../rig-asking/ILedCoordinate";
import type { IFault } from "./IFault";
import type { IFaults } from "./IFaults";
import type { IJointStretch } from "./IJointStretch";
import type { IRequirement } from "./IRequirement";
import { coordinateAllowance } from "./coordinateAllowance";
import { coordinateTolerance } from "./coordinateTolerance";
import { couplingCoordinates } from "./couplingCoordinates";
import { cubicFaults } from "./cubicFaults";
import { joinFaults } from "./joinFaults";
import { jointStretches } from "./jointStretches";
import { latchFaults } from "./latchFaults";
import { ledFaults } from "./ledFaults";
import { limitOf } from "./limitOf";
import { ringFaults } from "./ringFaults";
import { sumCubics } from "./sumCubics";
import { tableFaults } from "./tableFaults";

/**
 * List the couplings of a body's rig, which always hold.
 *
 * A range of a sum and the bounds of a latch have the allowance of their coordinates, in a sum
 * that of the one which comes off worst. Where a coordinate has to follow others it is joined
 * by cubics, so there the tolerance of that coordinate counts in the same way. A ring is closed by cubics too, so the tolerance of places and
 * turns counts for it.
 */
export function couplingRequirements(
  props: AutoMovieKinematicsBaseChecking.IProps,
  body: number,
  interval: IAutoMovieMotionInterval,
): IRequirement[] {
  const { staging, pieces } = props;
  const { id, rig } = staging.bodies[body]!;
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
  return rig.couplings.flatMap((
    coupling: IAutoMovieResolvedRig.ICoupling,
    number: number,
  ): IRequirement[] => {
    const coordinates: readonly number[] = couplingCoordinates(rig, coupling);
    const name: string = rig.rig.couplings![number]!.id;
    const unit: AutoMovieStagingUnit = coordinates.length === 0 ? "1" : rig.coordinates[coordinates[0]!]!.unit;
    const add = (
      field: string,
      limit: number,
      test: (stretch: IJointStretch) => readonly IFault[],
      order: readonly number[],
    ): IRequirement => ({
      of: limitOf(id, name, field, limit, unit),
      statement: -1,
      bodies: [body],
      reads: [{ body, root: false, coordinates: Int32Array.from(coordinates) }],
      interval,
      anchors: [],
      test: (asked: IAutoMovieMotionInterval): IFaults => ({
        missing: null,
        faults: joinFaults(jointStretches(pieces, body, order, asked).flatMap(test)),
      }),
    });
    if (coupling.type === "sum") {
      const { least, most, factors } = coupling;
      const own: number = Array.from(coupling.coordinates, (
        one: number,
        slot: number,
      ): number => Math.abs(factors[slot]!) * (least === most ? near : past)(one))
        .reduce((a: number, b: number): number => Math.min(a, b));
      const sides: readonly (readonly [limit: number, least: number, most: number])[] =
        least === most ? [[most, least, most]] : [[least, least, Infinity], [most, -Infinity, most]];
      return sides
        .filter(([limit]): boolean => Math.abs(limit) < Infinity)
        .map(([limit, low, high]): IRequirement =>
          add("range", limit, (
            { start, seconds, curves }: IJointStretch,
          ): IFault[] =>
            cubicFaults(sumCubics(curves, factors, 0), start, seconds, {
              least: low, most: high, tolerance: own, scale: own > 0 ? own : 1, unit,
            }), Array.from(coupling.coordinates)),
        );
    }
    if (coupling.type === "table") {
      const tolerance: number = near(coupling.follower);
      return [add("rows", 0, (stretch: IJointStretch): IFault[] =>
        tableFaults(stretch, coupling.rows, 2, 1, { least: 0, most: 0, tolerance, scale: tolerance > 0 ? tolerance : 1, unit }),
      [coupling.follower, coupling.leader])];
    }
    if (coupling.type === "rod" || coupling.type === "swing") {
      const { follower } = coupling;
      const led: ILedCoordinate = { coupling, follower, leaders: AutoMovieGeometryRigRoomOperations.leadersOf(coupling, follower) };
      const one: IRequirement = add(coupling.type === "rod" ? "rod" : "rows", 0, (
        stretch: IJointStretch,
      ): readonly IFault[] =>
        ledFaults(rig, led, stretch, near(follower)), [follower, ...led.leaders]);
      return [{
        ...one,
        test: (asked: IAutoMovieMotionInterval): IFaults => ({ ...one.test(asked), sampled: true }),
        of: limitOf(id, name, coupling.type === "rod" ? "rod" : "rows", 0, rig.coordinates[follower]!.unit),
      }];
    }
    if (coupling.type === "latch") {
      const tolerance: number = past(coupling.by);
      return [add("free", coupling.least > -Infinity ? coupling.least : coupling.most, (
        stretch: IJointStretch,
      ): IFault[] =>
        latchFaults(stretch, { least: coupling.least, most: coupling.most, tolerance, scale: tolerance > 0 ? tolerance : 1, unit: rig.coordinates[coupling.by]!.unit }),
      [coupling.locked, coupling.by])];
    }
    return [{
      ...add("hold", 0, (): IFault[] => [], []),
      of: limitOf(id, name, "hold", 0, "m"),
      test: (asked: IAutoMovieMotionInterval): IFaults => ringFaults(props, body, coupling, asked),
    }];
  });
}
