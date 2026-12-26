import type {
  AutoMovieStagingUnit,
  IAutoMovieMotionInterval,
  IAutoMovieRigFreedom,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IFault } from "./IFault";
import type { IJointStretch } from "./IJointStretch";
import type { IRequirement } from "./IRequirement";
import { certainExcess } from "./certainExcess";
import { coordinateAllowance } from "./coordinateAllowance";
import { coordinateFreedom } from "./coordinateFreedom";
import { coordinateName } from "./coordinateName";
import { coordinateTolerance } from "./coordinateTolerance";
import { cubicDerivative } from "./cubicDerivative";
import { cubicFaults } from "./cubicFaults";
import { joinFaults } from "./joinFaults";
import { jointStretches } from "./jointStretches";
import { limitOf } from "./limitOf";
import { rateAllowance } from "./rateAllowance";
import { tableFaults } from "./tableFaults";

/**
 * List the range, the speed and the acceleration that the rig of a body states for each
 * coordinate.
 *
 * They hold over all the time of the body, with the growth and the fading of every
 * correction. A range has the allowance of its coordinate. A speed or an acceleration may
 * pass its limit by what the tolerance of time takes away. Beside such a miss stands what every
 * way through the same poses passes, which tells whether more time or another knot mends it.
 */
export function limitRequirements(
  { staging, schedule, pieces }: AutoMovieKinematicsBaseChecking.IProps,
  body: number,
  interval: IAutoMovieMotionInterval,
): IRequirement[] {
  const { id, rig } = staging.bodies[body]!;
  // Keep rate-limit faults separate across phase and scheduled-moment boundaries so a
  // certain excess in a short handoff phase never bleeds into an adjacent movement phase.
  const rateCuts: ReadonlySet<number> = new Set([
    ...schedule.phases.flatMap(({ interval: { start, end } }) => [start, end]),
    ...schedule.seconds.filter((second) => second < Infinity),
  ]);
  return rig.coordinates.flatMap((
    { least, most, unit, of, link, by },
    number,
  ): IRequirement[] => {
    const tolerance: number = coordinateTolerance(rig, number, staging.staging.tolerance);
    const past: number = coordinateAllowance(rig, number, staging.staging.tolerance);
    const freedom: IAutoMovieRigFreedom | null = coordinateFreedom(rig, number);
    const speed: number | undefined = freedom?.speed ?? (link < 0 ? rig.rig.channels?.find((
      one,
    ) => one.id === of)?.speed : undefined);
    const list: IRequirement[] = [];
    const add = (
      field: string,
      limit: number,
      [low, high]: readonly [number, number],
      order: 0 | 1 | 2,
      per: AutoMovieStagingUnit,
    ): void => {
      list.push({
        of: limitOf(id, coordinateName(rig, number), field, limit, per),
        statement: -1,
        bodies: [body],
        reads: [{ body, root: false, coordinates: Int32Array.of(number) }],
        interval,
        anchors: [],
        test: (asked) => ({
          missing: null,
          faults: joinFaults(
            jointStretches(pieces, body, [number], asked).flatMap((
              { start, seconds, curves }: IJointStretch,
            ): IFault[] => {
              const own: Float64Array = cubicDerivative(curves[0]!, order);
              const allowed: number = order === 0 ? past
                : rateAllowance(schedule.phases, { start, end: start + seconds }, high, order, staging.staging.tolerance.time);
              const faults: IFault[] = cubicFaults(own, start, seconds, { least: low, most: high, tolerance: allowed, scale: (order ? tolerance : past) || 1, unit: per });
              if (order === 0) return faults;
              const certain: number = certainExcess(own, seconds, order, high);
              return faults.map((fault: IFault): IFault => ({ ...fault, certain: certain > allowed ? certain : 0 }));
            }),
            order === 0 ? undefined : rateCuts,
          ),
        }),
      });
    };
    if (least > -Infinity) add("range", least, [least, Infinity], 0, unit);
    if (most < Infinity) add("range", most, [-Infinity, most], 0, unit);
    if (speed !== undefined)
      add("speed", speed, [-speed, speed], 1, `${unit}/s` as AutoMovieStagingUnit);
    if (freedom?.acceleration !== undefined)
      add("acceleration", freedom.acceleration, [-freedom.acceleration, freedom.acceleration], 2, `${unit}/s2` as AutoMovieStagingUnit);
    if (by === null) return list;

    for (const [side, field] of [[1, "least"], [2, "most"]] as const)
      list.push({
        of: limitOf(id, coordinateName(rig, number), `rangeBy.${field}`, side === 1 ? least : most, unit),
        statement: -1,
        bodies: [body],
        reads: [{ body, root: false, coordinates: Int32Array.of(number, by.coordinate).sort((
          a,
          b,
        ) => a - b) }],
        interval,
        anchors: [],
        test: (asked) => ({
          missing: null,
          faults: joinFaults(
            jointStretches(pieces, body, [number, by.coordinate], asked).flatMap((
              stretch: IJointStretch,
            ): IFault[] =>
              tableFaults(stretch, by.rows, 3, side, {
                least: side === 1 ? 0 : -Infinity,
                most: side === 1 ? Infinity : 0,
                tolerance: past,
                scale: past || 1,
                unit,
              }),
            ),
          ),
        }),
      });
    return list;
  });
}
