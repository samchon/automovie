import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieStagingUnit,
  IAutoMovieMotionInterval,
  IAutoMovieRigFreedom,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { channelOf } from "../joint-keeping/channelOf";
import type { ICubicEvidence } from "./ICubicEvidence";
import type { IFault } from "./IFault";
import type { IRigRequirement } from "./IRigRequirement";
import { certainExcess } from "./certainExcess";
import { coordinateAllowance } from "./coordinateAllowance";
import { coordinateFreedom } from "./coordinateFreedom";
import { coordinateName } from "./coordinateName";
import { coordinateTolerance } from "./coordinateTolerance";
import { cubicDerivative } from "./cubicDerivative";
import { cubicFaults } from "./cubicFaults";
import { limitOf } from "./limitOf";
import { prepareRateAllowance } from "./prepareRateAllowance";
import { tableFaults } from "./tableFaults";
import { testJoints } from "./testJoints";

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
  { staging, schedule }: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "schedule">,
  body: number,
  interval: IAutoMovieMotionInterval,
  shared?: {
    readonly allowance: ReturnType<typeof prepareRateAllowance>;
    readonly rateCuts: ReadonlySet<number>;
  },
): IRigRequirement[] {
  const { id, rig } = staging.bodies[body]!;
  const allowance =
    shared?.allowance ??
    prepareRateAllowance(schedule.phases, staging.staging.tolerance.time);
  // Keep rate-limit faults separate across phase and scheduled-moment boundaries so a
  // certain excess in a short handoff phase never bleeds into an adjacent movement phase.
  const rateCuts: ReadonlySet<number> =
    shared?.rateCuts ??
    new Set([
      ...schedule.phases.flatMap(({ interval: { start, end } }) => [start, end]),
      ...schedule.seconds.filter((second) => second < Infinity),
    ]);
  return rig.coordinates.flatMap((
    { least, most, unit, by },
    number,
  ): IRigRequirement[] => {
    const tolerance: number = coordinateTolerance(rig, number, staging.staging.tolerance);
    const past: number = coordinateAllowance(rig, number, staging.staging.tolerance);
    const freedom: IAutoMovieRigFreedom | null = coordinateFreedom(rig, number);
    const speed: number | undefined = freedom?.speed ?? channelOf(rig, number)?.speed;
    const list: IRigRequirement[] = [];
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
        test: ({ joints }, asked, kept) => testJoints(joints([number], asked), kept, (
          stretch,
        ) => {
          const { start, seconds, curves } = stretch;
          const coefficients: Float64Array = curves[0]!;
          const own: Float64Array = order === 0 ? coefficients : cubicDerivative(coefficients, order);
          const range: ICubicEvidence = (order === 0 ? stretch.position : undefined) ?? {
            body, coordinate: number, start, seconds, order, unit: per, coefficients,
            raw: AutoMovieGeometryCubicPieceOperations.cubicRange(own, 0, 0, seconds),
          };
          if (order === 0) stretch.position = range;
          const allowed: number = order === 0 ? past
            : allowance({ start, end: start + seconds }, high, order);
          const faults: IFault[] = cubicFaults(
            own, start, seconds,
            { least: low, most: high, tolerance: allowed, scale: (order ? tolerance : past) || 1, unit: per },
            range.raw, order === 0 ? undefined : { curve: coefficients, order },
          );
          if (order === 0 || faults.length === 0) return { faults, range };
          const certain: number = certainExcess(own, seconds, order, high);
          return { range, faults: faults.map((fault: IFault): IFault => ({ ...fault, certain: certain > allowed ? certain : 0 })) };
        }, order === 0 ? undefined : rateCuts),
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
        test: ({ joints }, asked, kept) => testJoints(joints([number, by.coordinate], asked), kept, (
          stretch,
        ) =>
          tableFaults(stretch, by.rows, 3, side, {
            least: side === 1 ? 0 : -Infinity,
            most: side === 1 ? Infinity : 0,
            tolerance: past,
            scale: past || 1,
            unit,
          })),
      });
    return list;
  });
}
