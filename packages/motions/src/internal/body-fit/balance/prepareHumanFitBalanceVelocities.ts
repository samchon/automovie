import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanJacobianVelocity } from "../../arm-trajectory/kinematics/prepareHumanJacobianVelocity";

/**
 * The mass centre's velocity under each posture variable.
 * Parameter body: The body and its mass model.
 * Parameter moves: The bones each variable moves, in motion order.
 * Returns: The reader of the world metres per variable unit, in motion order,
 * from the bones on which the motions were derived and the geometric
 * Jacobian's variable motions.
 */
export function prepareHumanFitBalanceVelocities(
  body: IAutoMovieMotionHumanBody,
  moves: readonly IAutoMovieMotionHumanJacobian.IMotion["moves"][],
): (
  bones: IAutoMovieResolvedBones,
  motions: readonly IAutoMovieMotionHumanJacobian.IMotion[],
) => IAutoMovieVector3[] {
  const m: IAutoMovieResolveCenterOfMass.IModel = body.massModel;
  const segments: ISegment[] = m.segments.map(
    (s: IAutoMovieResolveCenterOfMass.IModel["segments"][number]): ISegment => ({
      index: AutoMovieEngineBoneIndex[s.bone],
      point: s.point,
      mass: s.mass,
      velocities: moves.map((moved) =>
        prepareHumanJacobianVelocity(moved, s.bone),
      ),
    }),
  );
  const inverseMass: number = 1 / m.mass;
  return (
    bones: IAutoMovieResolvedBones,
    motions: readonly IAutoMovieMotionHumanJacobian.IMotion[],
  ): IAutoMovieVector3[] => {
    if (motions.length === 0) return [];
    const points: (IAutoMovieVector3 | undefined)[] = segments.map(
      (s: ISegment): IAutoMovieVector3 | undefined => {
        const b: IAutoMovieResolvedBone | undefined = bones[s.index];
        return b === undefined
          ? undefined
          : AutoMovieEngineVector3.add(
              b.worldPosition,
              AutoMovieEngineQuaternion.rotateVector(b.worldRotation, s.point),
            );
      },
    );
    return motions.map(
      (
        motion: IAutoMovieMotionHumanJacobian.IMotion,
        k: number,
      ): IAutoMovieVector3 => {
        let x: number = 0;
        let y: number = 0;
        let z: number = 0;
        for (let i: number = 0; i < segments.length; ++i) {
          const at: IAutoMovieVector3 | undefined = points[i];
          if (at === undefined) continue;
          const s: ISegment = segments[i]!;
          const velocity: IAutoMovieVector3 = s.velocities[k]!(motion, at);
          x = x + velocity.x * s.mass;
          y = y + velocity.y * s.mass;
          z = z + velocity.z * s.mass;
        }
        return { x: x * inverseMass, y: y * inverseMass, z: z * inverseMass };
      },
    );
  };
}

/**
 * A mass segment, its bone's place in the posed list, and its point's velocity
 * under each variable.
 */
interface ISegment {
  index: number;
  point: IAutoMovieVector3;
  mass: number;
  velocities: ReturnType<typeof prepareHumanJacobianVelocity>[];
}
