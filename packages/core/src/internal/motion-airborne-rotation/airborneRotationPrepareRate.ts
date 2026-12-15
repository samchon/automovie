import type {
  IAutoMovieIntegrateAirborneRotation,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import { airborneInstantFactor } from "../airborne-motion/airborneInstantFactor";
import type { IPreparedPhysicalInertiaFactor } from "../physical-inertia/IPreparedPhysicalInertiaFactor";
import { prepareInverseTensor } from "./prepareInverseTensor";

/**
 * Prepare the root's angular velocity under a momentum.
 */
export function airborneRotationPrepareRate(
  momentum: IAutoMovieVector3,
): (
  instant: IAutoMovieIntegrateAirborneRotation.IInstant,
) => IAutoMovieVector3 {
  const carriedMomentum: IAutoMovieVector3 =
    AutoMovieCoreVector3.copy(momentum);
  return (
    instant: IAutoMovieIntegrateAirborneRotation.IInstant,
  ): IAutoMovieVector3 => {
    const factor: IPreparedPhysicalInertiaFactor | undefined =
      airborneInstantFactor(instant);
    const carried: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      carriedMomentum,
      instant.relative,
    );
    return factor === undefined
      ? prepareInverseTensor(instant.inertia)(carried)
      : factor.solve(carried);
  };
}
