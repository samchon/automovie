import type {
  IAutoMoviePrincipalTensorFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEnginePhysics } from "../../../physics/AutoMovieEnginePhysics";
import { physicalInertiaFactor } from "../../../physics/internal/physicalInertiaFactor";
import type { AutoMovieEngineMotionAirborneRotation } from "../../AutoMovieEngineMotionAirborneRotation";
import type { IAirborneInstantFactor } from "./IAirborneInstantFactor";
import type { IAirborneOwnedInstant } from "./IAirborneOwnedInstant";

/*
 * Issue one physical instant with privately owned tensor sufficient statistics.
 *
 * The public inertia is the principal representation of a copy of the same
 * tensor, read afresh on each access; the tensor's factor is made with the
 * instant. Relative momentum is evaluated synchronously, never deferred into
 * playback.
 */
export function AirborneShapeInertia(
  matrix: number[][],
  relative: IAutoMovieVector3,
  statistics?: AutoMovieEngineMotionAirborneRotation.IStatistics,
  factor?: physicalInertiaFactor.IPrepared | null,
): IAirborneOwnedInstant {
  if (factor === undefined && statistics !== undefined)
    statistics.factorizations++;
  const state: IAirborneInstantFactor = {
    factor: factor === undefined ? physicalInertiaFactor(matrix) : factor,
  };
  return {
    shape: state,
    get inertia(): IAutoMoviePrincipalTensorFrame {
      if (statistics !== undefined) statistics.publicJacobi++;
      return AutoMovieEnginePhysics.physicalPrincipalAxes(
        matrix.map((row: number[]): number[] => [...row]),
      );
    },
    relative,
  };
}
