import type { IAutoMovieVector3, IAutoMovieCombinePhysicalMassProperties, IAutoMovieQuaternion } from "@automovie/interface";
import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEnginePhysicalInertiaTensor } from "../../physics/AutoMovieEnginePhysicalInertiaTensor";
import { AutoMovieEngineMotionSampling } from "../../motion/AutoMovieEngineMotionSampling";

import type { IStencil } from "./IStencil";

/**
 * The relative angular momentum about the centre at a knot, as a point value of
 * the fourth order in the step: each part's orbital momentum `m (c - C) x c'`
 * with its centre's velocity from the knots' derivative stencil
 * (`prepareDerivativeWeights`), and its spin `I w` with `w` the stencil applied to the
 * rotation vectors that carry the part's principal frame at the knot to its
 * frame at each neighbouring knot (`AutoMovieEngineMotionSampling.samplePoseVelocityRotationVector` of `q_j
 * q_k^-1`): that vector is a smooth function of time whose derivative at the
 * knot is the angular velocity, so the stencil reads it to the same order. The
 * velocity of the centre drops out, as the parts' offsets from it sum to zero.
 */
export function preparePointMomentum(
  knots: readonly AutoMovieEngineKinematics.IPosedBody[],
  stencils: readonly IStencil[],
): (k: number) => IAutoMovieVector3 {
  return (k: number): IAutoMovieVector3 => {
    const here: AutoMovieEngineKinematics.IPosedBody = knots[k]!;
    const { start, weights }: IStencil = stencils[k]!;
    let x: number = 0;
    let y: number = 0;
    let z: number = 0;
    for (let i: number = 0; i < here.parts.length; i++) {
      const part: IAutoMovieCombinePhysicalMassProperties.IPart =
        here.parts[i]!;
      const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
        part.inertiaRotation,
      );
      let vx: number = 0;
      let vy: number = 0;
      let vz: number = 0;
      let wx: number = 0;
      let wy: number = 0;
      let wz: number = 0;
      for (let j: number = 0; j < weights.length; ++j) {
        const weight: number = weights[j]!;
        const other: IAutoMovieCombinePhysicalMassProperties.IPart =
          knots[start + j]!.parts[i]!;
        vx += weight * other.centerOfMass.x;
        vy += weight * other.centerOfMass.y;
        vz += weight * other.centerOfMass.z;
        if (start + j === k) continue;
        const turn: IAutoMovieVector3 =
          AutoMovieEngineMotionSampling.samplePoseVelocityRotationVector(
            AutoMovieEngineQuaternion.multiply(other.inertiaRotation, inverse),
          );
        wx += weight * turn.x;
        wy += weight * turn.y;
        wz += weight * turn.z;
      }
      const rx: number = part.centerOfMass.x - here.centre.x;
      const ry: number = part.centerOfMass.y - here.centre.y;
      const rz: number = part.centerOfMass.z - here.centre.z;
      const spin: IAutoMovieVector3 =
        AutoMovieEnginePhysicalInertiaTensor.prepareSpin(part)(
          part.inertiaRotation,
          {
            x: wx,
            y: wy,
            z: wz,
          },
        );
      x += (ry * vz - rz * vy) * part.mass + spin.x;
      y += (rz * vx - rx * vz) * part.mass + spin.y;
      z += (rx * vy - ry * vx) * part.mass + spin.z;
    }
    return { x, y, z };
  };
}
