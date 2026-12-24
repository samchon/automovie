import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedBones as Bones,
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieHumanLimbGoal,
  IAutoMoviePose,
  IAutoMovieResult as Result,
} from "@automovie/interface";

import { prepareLimbFit } from "../human-action/prepareLimbFit";
import type { ITravelPose } from "../human-travel/ITravelPose";
import { motionFailure } from "../motion/motionFailure";
import { rigSite, type IRig } from "../performance/retainedRigs";
import type { IBarGrip } from "./IBarGrip";

export function barArms(
  rig: IRig,
  grips: readonly IBarGrip[],
  entry: Bones,
  base: Frame,
) {
  const arms: IArm[] = [];
  for (const grip of grips) {
    const { side, wrist, socket } = grip;
    const limb = `${side}Arm` as const;
    const shoulder = entry[Index[`${side}UpperArm`]];
    const elbow = entry[Index[`${side}LowerArm`]];
    const fit = prepareLimbFit(rig, limb);
    if (!shoulder || !elbow || !fit) return undefined;
    // The same posterior elbow branch as prepareBearings, retained from
    // entry to release, including the singular straight-arm hang.
    const length: number = V.distance(
      shoulder.worldPosition,
      elbow.worldPosition,
    );
    const pole = Q.rotateVector(
      base.rotation,
      V.add(shoulder.worldPosition, { x: 0, y: 0, z: -length }),
    );
    const limits = [{ contact: socket.position, bound: Tolerance.FILM_SITE }];
    const goal = (root: Frame) => ({
      point: wrist.position,
      rotation: wrist.rotation,
      contact: socket.position,
      limits,
      bend: V.add(root.position, pole),
      reach: "exact" as const,
      planted: true,
    });
    arms.push({ limb, fit, goal });
  }
  return {
    goals(root: Frame): ITravelPose["limbs"] {
      const limbs: ITravelPose["limbs"] = {};
      for (const arm of arms) limbs[arm.limb] = arm.goal(root);
      return limbs;
    },
    fit(
      root: Frame,
      pose: IAutoMoviePose,
      bones: Bones,
      action: string,
    ): Result<IAutoMoviePose, Finding, null> {
      const world = Rigid.prepareCompose(root);
      for (const arm of arms) {
        const result = arm.fit(root, pose, bones, arm.goal(root), action);
        if (!result.success) return { ...result, value: null };
        ({ pose, bones } = result.value);
      }
      for (const { site, target } of grips) {
        const local = rigSite(rig, bones, site);
        const actual = local && world(local);
        if (!actual || !(V.distance(actual.position, target.position) <= Tolerance.FILM_SITE &&
            Q.angle(actual.rotation, target.rotation) <= Tolerance.FILM_SITE_ATTITUDE * Q.DEG2RAD))
          return motionFailure("motion.bar", "support", site, "a fitted grip centre and attitude",
            "The displayed hand misses its station.", ["props", "contacts"]);
      }
      return { success: true, value: pose };
    },
  };
}

interface IArm {
  readonly limb: "leftArm" | "rightArm";
  readonly fit: NonNullable<ReturnType<typeof prepareLimbFit>>;
  goal(root: Frame): IAutoMovieHumanLimbGoal;
}
