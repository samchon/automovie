import { AutoMovieEngineKinematicsJointRotation } from "@automovie/engine";
import type {
  IAutoMovieJointAxes,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
} from "@automovie/interface";

import type { IPremised } from "./IPremised";
import type { IReadings } from "./IReadings";
import { agrees } from "./agrees";

/**
 * Prepare whether a branch's rotation is the premised sinusoid: the fitted
 * readings give the decomposition's own principal angles at two more swivels,
 * within a hundredth of the slack, wherever both are away from gimbal lock.
 */
export function preparePremised(basis: IAutoMovieJointAxes): IPremised {
  const decompose: (q: IAutoMovieQuaternion) => IAutoMovieResolvedJointAngles =
    AutoMovieEngineKinematicsJointRotation.prepareDecomposeJointRotation(basis);
  return (
    upper: (swivel: number) => IAutoMovieQuaternion,
    readings: IReadings,
  ): boolean => {
    for (const swivel of [45, 225]) {
      const actual: IAutoMovieResolvedJointAngles = decompose(upper(swivel));
      if (
        !agrees(readings.flexion, swivel, actual.flexion) ||
        !agrees(readings.abduction, swivel, actual.abduction) ||
        !agrees(readings.twist, swivel, actual.twist)
      )
        return false;
    }
    return true;
  };
}
