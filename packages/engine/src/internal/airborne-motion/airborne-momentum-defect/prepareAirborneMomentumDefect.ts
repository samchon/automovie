import type {
  IAutoMovieIntegrateAirborneRotation,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
import type { IPreparedPhysicalInertiaFactor } from "../../physical-inertia/IPreparedPhysicalInertiaFactor";
import { airborneInstantFactor } from "../airborneInstantFactor";
import type { MomentumTolerance } from "./MomentumTolerance";
import { physicalScale } from "./physicalScale";

/**
 * Measure a dense flight's angular-momentum defect in the actual mass model.
 *
 * The reconstructed world momentum is R (I omega + h), using the same
 * root-frame principal inertia and relative momentum as the flight ODE.
 * Comparing it directly with the requested world momentum retains inertia
 * anisotropy and cancellation between root and segment motion. An angular
 * rate's relative error alone does not bound this physical error.
 * Parameter history: The pure root-frame shape history of this integration.
 * Parameter momentum: Its unchanged world angular momentum, kg m²/s.
 * Parameter tolerance: Relative momentum share and absolute kg m²/s budget, finite
 * and nonnegative with at least one positive.
 * Returns: A pure reader of seconds, unit world orientation and dense body
 * angular velocity in rad/s, returning the normalized defect; zero budget
 * admits only exactly zero defect.
 * For an invalid budget or nonpositive principal moments.
 */
export function prepareAirborneMomentumDefect(
  history: IAutoMovieIntegrateAirborneRotation.IHistory,
  momentum: IAutoMovieVector3,
  tolerance: MomentumTolerance,
): (
  t: number,
  orientation: IAutoMovieQuaternion,
  angularVelocity: IAutoMovieVector3,
) => number {
  const { relative, absolute }: MomentumTolerance = tolerance;
  if (relative < 0 || absolute < 0 || relative + absolute <= 0)
    throw new Error(
      "Airborne momentum needs a nonnegative, nonzero physical error budget",
    );
  const target: IAutoMovieVector3 = {
    x: momentum.x,
    y: momentum.y,
    z: momentum.z,
  };
  const scale: number = physicalScale(target, relative, absolute);
  const measure: (error: number) => number =
    scale === 0
      ? (error: number): number => (error === 0 ? 0 : Infinity)
      : (error: number): number => error / scale;
  return (
    t: number,
    orientation: IAutoMovieQuaternion,
    angularVelocity: IAutoMovieVector3,
  ): number => {
    const instant: IAutoMovieIntegrateAirborneRotation.IInstant =
      history(t);
    const factor: IPreparedPhysicalInertiaFactor | undefined =
      airborneInstantFactor(instant);
    const relative: IAutoMovieVector3 = instant.relative;

    let body: IAutoMovieVector3;
    if (factor !== undefined) body = factor.apply(angularVelocity);
    else {
      const {
        moments,
        rotation,
      }: IAutoMovieIntegrateAirborneRotation.IInstant["inertia"] =
        instant.inertia;
      if (moments.x <= 0 || moments.y <= 0 || moments.z <= 0)
        throw new Error(
          "Airborne momentum defect needs positive principal moments",
        );
      const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(rotation),
        angularVelocity,
      );
      local.x *= moments.x;
      local.y *= moments.y;
      local.z *= moments.z;
      body = AutoMovieEngineQuaternion.rotateVector(rotation, local);
    }
    body.x += relative.x;
    body.y += relative.y;
    body.z += relative.z;
    const world: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      orientation,
      body,
    );
    return measure(
      Math.hypot(world.x - target.x, world.y - target.y, world.z - target.z),
    );
  };
}
