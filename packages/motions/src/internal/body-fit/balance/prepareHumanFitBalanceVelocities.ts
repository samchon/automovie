import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanJacobianVelocity } from "../../arm-trajectory/kinematics/prepareHumanJacobianVelocity";
import type { ISegment } from "./prepare-human-fit-balance-velocities/ISegment";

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
      index: AutoMovieCoreBoneIndex[s.bone],
      point: s.point,
      mass: s.mass,
      velocity: prepareHumanJacobianVelocity(null, s.bone),
    }),
  );
  // Restrict each Jacobian column to the segment masses that actually
  // move. Preserve mass-model order, including multiple masses on one bone.
  const all: number[] = segments.map((_: ISegment, i: number): number => i);
  const columns: number[][] = moves.map(
    (moved: IAutoMovieMotionHumanJacobian.IMotion["moves"]): number[] =>
      moved === null
        ? all
        : all.filter((i: number): boolean =>
            moved.includes(m.segments[i]!.bone),
          ),
  );
  const active: readonly number[] = columns.includes(all)
    ? all
    : [...new Set(columns.flat())];
  const inverseMass: number = 1 / m.mass;
  return (
    bones: IAutoMovieResolvedBones,
    motions: readonly IAutoMovieMotionHumanJacobian.IMotion[],
  ): IAutoMovieVector3[] => {
    if (motions.length === 0) return [];
    const points: (IAutoMovieVector3 | undefined)[] = [];
    for (const i of active) {
      const s: ISegment = segments[i]!;
      const b: IAutoMovieResolvedBone | undefined = bones[s.index];
      if (b !== undefined)
        points[i] = AutoMovieCoreVector3.add(
          b.worldPosition,
          AutoMovieCoreQuaternion.rotateVector(b.worldRotation, s.point),
        );
    }
    return motions.map(
      (
        motion: IAutoMovieMotionHumanJacobian.IMotion,
        k: number,
      ): IAutoMovieVector3 => {
        let x: number = 0;
        let y: number = 0;
        let z: number = 0;
        for (const i of columns[k]!) {
          const at: IAutoMovieVector3 | undefined = points[i];
          if (at === undefined) continue;
          const s: ISegment = segments[i]!;
          const velocity: IAutoMovieVector3 = s.velocity(motion, at);
          x = x + velocity.x * s.mass;
          y = y + velocity.y * s.mass;
          z = z + velocity.z * s.mass;
        }
        return { x: x * inverseMass, y: y * inverseMass, z: z * inverseMass };
      },
    );
  };
}
