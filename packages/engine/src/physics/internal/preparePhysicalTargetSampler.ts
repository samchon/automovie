import type {
  IAutoMovieRigidTransform,
  IAutoMovieSamplePhysicalTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

/*
 * Compile one interval's motion coefficients from copies of its two poses;
 * returned vectors are independently owned.
 */
export function preparePhysicalTargetSampler(
  before: IAutoMovieRigidTransform,
  after: IAutoMovieRigidTransform,
  rate: number,
): (fraction: number) => IAutoMovieSamplePhysicalTarget.IResult {
  const first: IAutoMovieRigidTransform = {
        position: { ...before.position },
        rotation: { ...before.rotation },
      };
      const last: IAutoMovieRigidTransform = {
    position: { ...after.position },
        rotation: { ...after.rotation },
      };
      const displacement: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(last.position, first.position);
      const velocity: IAutoMovieVector3 = AutoMovieEngineVector3.scale(displacement, rate);
      const delta: IAutoMovieRigidTransform["rotation"] = AutoMovieEngineQuaternion.multiply(
        last.rotation,
        AutoMovieEngineQuaternion.inverse(first.rotation),
      );
      const sign: number = delta.w < 0 ? -1 : 1;
      const norm: number = Math.hypot(delta.x, delta.y, delta.z);
      const scale: number =
        norm < 1e-12
          ? 2 * sign * rate
          : (2 * Math.atan2(norm, Math.abs(delta.w)) * sign * rate) / norm;
      const angularVelocity: IAutoMovieVector3 = {
    x: delta.x * scale,
    y: delta.y * scale,
    z: delta.z * scale,
  };
  return (fraction: number): IAutoMovieSamplePhysicalTarget.IResult => {
    return {
      pose: {
        position: AutoMovieEngineVector3.add(
          first.position,
          AutoMovieEngineVector3.scale(displacement, fraction),
        ),
        rotation: AutoMovieEngineQuaternion.slerp(first.rotation, last.rotation, fraction),
      },
      velocity: { ...velocity },
      angularVelocity: { ...angularVelocity },
    };
  };
}
