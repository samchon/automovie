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
import { joinFaults } from "./joinFaults";
import { readCoordinate } from "./readCoordinate";
import { valueFaults } from "./valueFaults";

/**
 * Find where a locked coordinate does not have the value that it had when the lock began.
 *
 * @param begin The second at which it began.
 * @param count How many coordinates it names. They stand first among those of the statement.
 */
export function lockFaults(
  props: AutoMovieKinematicsBaseChecking.IProps,
  number: number,
  begin: number,
  count: number,
  interval: IAutoMovieMotionInterval,
): IFault[] {
  const { staging, pieces } = props;
  const faults: IFault[] = staging.statements[number]!.coordinates.slice(0, count).flatMap(
    (use: IAutoMovieResolvedCoordinateUse): IFault[] => {
      const { rig }: { readonly rig: IAutoMovieResolvedRig } = staging.bodies[use.body]!;
      const first: number = use.coordinates[0]!;
      const bound: IMeasureBound = boundNumber(
        readCoordinate(staging, pieces, use, begin, "right").value,
      );
      const tolerance: number = coordinateTolerance(
        rig,
        first,
        staging.staging.tolerance,
      );
      return valueFaults(
        props,
        use,
        {
          least: bound,
          most: bound,
          order: 0,
          tolerance,
          unit: rig.coordinates[first]!.unit,
          side: "right",
        },
        interval,
      );
    },
  );
  return joinFaults(
    faults.sort(
      (a: IFault, b: IFault): number => a.interval.start - b.interval.start,
    ),
  );
}
