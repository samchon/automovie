import {
  AutoMovieEnginePhysicalProjectile,
  type IAutoMovieEngineRefusal,
} from "@automovie/engine";
import type { IAutoMovieMotionPreparationSuccess } from "@automovie/interface";

import type { IFractureSupport } from "./IFractureSupport";

/** Lift the level plane to the height at which the reference point stops. */
export function prepareFractureFloor(
  support: number,
  floor: number,
):
  | IAutoMovieMotionPreparationSuccess<IFractureSupport["floor"]>
  | IAutoMovieEngineRefusal<"floor"> {
  if (!(Math.abs(support) < Infinity))
    return {
      success: false,
      type: "floor",
      axis: "floor",
      value: floor,
      feasible: null,
      fix: "Use a representable floor height relative to the placed pieces.",
    };
  return {
    success: true,
    value: AutoMovieEnginePhysicalProjectile.planeCollider(
      "floor",
      { x: 0, y: support, z: 0 },
      { x: 0, y: 1, z: 0 },
    ),
  };
}
