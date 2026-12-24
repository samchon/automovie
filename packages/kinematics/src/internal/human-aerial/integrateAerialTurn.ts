import type {
  IAutoMovieQuaternion as Rotation,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import { AutoMoviePhysicsMomentumOperations as Momentum } from "@automovie/physics";

import type { aerialMassHistory } from "./aerialMassHistory";

/** Delegate free-flight rigid-body rotation and tangent integration to `@automovie/physics`. */
export function integrateAerialTurn(
  table: readonly { time: number; shape: Shape }[],
  axes: Rotation,
  directions: readonly Vector[],
  momentum: Vector,
) {
  return Momentum.integrateFreeFlightRotation(
    table,
    axes,
    directions,
    momentum,
  );
}

type Shape = NonNullable<ReturnType<NonNullable<ReturnType<typeof aerialMassHistory>>>>;
