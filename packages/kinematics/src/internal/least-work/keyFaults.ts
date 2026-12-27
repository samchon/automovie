import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieResolvedRig,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IMeasureBound } from "../motion-measuring/IMeasureBound";
import { boundNumber } from "../motion-measuring/boundNumber";
import type { IFault } from "./IFault";
import { coordinateTolerance } from "./coordinateTolerance";
import { valueFaults } from "./valueFaults";

/**
 * Find the keys of a statement whose values the movement does not have at their seconds.
 *
 * The moments of the keys stand behind both ends of the statement, and the coordinates in
 * the order of the keys. A key whose moment never comes is no key.
 */
export function keyFaults(
  props: AutoMovieKinematicsBaseChecking.IProps,
  number: number,
  { start, end }: IAutoMovieMotionInterval,
): IFault[] {
  const { staging, schedule } = props;
  const { statement, moments, coordinates } = staging.statements[number]!;
  if (statement.type !== "keys") return [];
  const before: number = moments.length - statement.keys.length;
  const faults: IFault[] = [];
  let next: number = 0;
  for (const [index, key] of statement.keys.entries()) {
    const second: number = schedule.seconds[moments[before + index]!]!;
    for (const { value } of key.values) {
      const use: IAutoMovieResolvedCoordinateUse = coordinates[next++]!;
      if (second < start || second > end) continue;
      const { rig }: { readonly rig: IAutoMovieResolvedRig } = staging.bodies[use.body]!;
      const first: number = use.coordinates[0]!;
      const bound: IMeasureBound = boundNumber(value);
      const tolerance: number = coordinateTolerance(rig, first, {
        ...staging.staging.tolerance,
        ...statement.tolerance,
      });
      faults.push(
        ...valueFaults(props, use, { least: bound, most: bound, order: 0, tolerance, unit: rig.coordinates[first]!.unit, side: "left" }, { start: second, end: second }),
      );
    }
  }
  return faults.sort((a: IFault, b: IFault): number => a.interval.start - b.interval.start);
}
