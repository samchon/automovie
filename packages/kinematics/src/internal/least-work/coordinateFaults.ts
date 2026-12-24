import type {
  AutoMovieStagingUnit,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IMeasureBounds } from "../motion-measuring/IMeasureBounds";
import type { IFault } from "./IFault";
import { coordinateTolerance } from "./coordinateTolerance";
import { valueFaults } from "./valueFaults";

/**
 * Find where the first coordinate that a statement names, or its rate, is not between two
 * bounds.
 *
 * The error of a rate that has none of its own is that of the coordinate for each second.
 *
 * @param own The tolerance that the statement states itself, or `null`.
 */
export function coordinateFaults(
  props: AutoMovieKinematicsBaseChecking.IProps,
  number: number,
  { least, most }: IMeasureBounds,
  order: 0 | 1,
  own: number | null,
  interval: IAutoMovieMotionInterval,
): IFault[] {
  const { bodies, staging, statements } = props.staging;
  const { statement, coordinates }: IAutoMovieResolvedStatement = statements[number]!;
  const use = coordinates[0]!;
  const { rig }: { readonly rig: IAutoMovieResolvedRig } = bodies[use.body]!;
  const first: number = use.coordinates[0]!;
  const { unit } = rig.coordinates[first]!;
  const stated = statement.type === "path" ? statement.tolerance : undefined;
  return valueFaults(props, use, {
    least, most, order, side: "left",
    tolerance: own ?? coordinateTolerance(rig, first, { ...staging.tolerance, ...stated }),
    unit: order === 0 ? unit : (`${unit}/s` as AutoMovieStagingUnit),
  }, interval);
}
