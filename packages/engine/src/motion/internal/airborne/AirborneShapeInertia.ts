import type {
  IAutoMoviePrincipalTensorFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEnginePhysics } from "../../../physics/AutoMovieEnginePhysics";
import type { IPreparedPhysicalInertiaFactor } from "../../../internal/physical-inertia/IPreparedPhysicalInertiaFactor";
import { preparePhysicalInertiaFactor } from "../../../internal/physical-inertia/preparePhysicalInertiaFactor";
import type { IAirborneOwnedInstant } from "./IAirborneOwnedInstant";

/*
 * Issue one physical instant with privately owned tensor sufficient statistics.
 *
 * The public inertia is the principal representation of a copy of the same
 * tensor, read afresh on each access; the tensor's factor is made with the
 * instant unless the caller's fixed tensor already has one. Relative momentum
 * is evaluated synchronously, never deferred into playback.
 */
export function AirborneShapeInertia(
  matrix: number[][],
  relative: IAutoMovieVector3,
  factor: IPreparedPhysicalInertiaFactor | null = preparePhysicalInertiaFactor(
    matrix,
  ),
): IAirborneOwnedInstant {
  return {
    factor: factor ?? undefined,
    get inertia(): IAutoMoviePrincipalTensorFrame {
      return AutoMovieEnginePhysics.physicalPrincipalAxes(
        matrix.map((row: number[]): number[] => [...row]),
      );
    },
    relative,
  };
}
