import type { IAutoMovieVector3, IAutoMovieIntegrateAirborneRotation } from "@automovie/interface";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { IPreparedPhysicalInertiaFactor } from "../physical-inertia/IPreparedPhysicalInertiaFactor";
import { airborneInstantFactor } from "../airborne-motion/airborneInstantFactor";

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
    AutoMovieEngineVector3.copy(momentum);
  return (
    instant: IAutoMovieIntegrateAirborneRotation.IInstant,
  ): IAutoMovieVector3 => {
    const factor: IPreparedPhysicalInertiaFactor | undefined =
      airborneInstantFactor(instant);
    const carried: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      carriedMomentum,
      instant.relative,
    );
    return factor === undefined
      ? prepareInverseTensor(instant.inertia)(carried)
      : factor.solve(carried);
  };
}
