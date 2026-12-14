import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreKinematics,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGuard,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IArm } from "./IArm";
import type { IFist } from "./IFist";
import type { IGlove } from "./IGlove";
import { prepareHumanGuardFist } from "./prepareHumanGuardFist";
import { prepareHumanGuardGlove } from "./prepareHumanGuardGlove";

/**
 * Prepare one arm of the guard: its fist's place and its glove's goal, the
 * elbow hanging below and ahead of the shoulder.
 */
export function prepareArm(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  lead: AutoMovieHumanSide,
  style: IAutoMovieMotionHumanGuard.Style | undefined,
): IArm {
  const left: boolean = side === "left";
  const outside: number = left ? 1 : -1;
  const { regions, sockets } = body.surfaces;
  const { upperArm, forearm, forearmRadius } = body.measure;
  const jaw: IAutoMovieHumanoidSurfaces.IFrame = left
    ? regions.jawLeft
    : regions.jawRight;
  const ear: IAutoMovieHumanoidSurfaces.IFrame = left
    ? regions.earLeft
    : regions.earRight;
  const jawBone: number = AutoMovieCoreBoneIndex[jaw.bone];
  const earBone: number = AutoMovieCoreBoneIndex[ear.bone];
  const shoulderBone: number = left
    ? AutoMovieCoreBoneIndex.leftUpperArm
    : AutoMovieCoreBoneIndex.rightUpperArm;
  const fist: IFist = prepareHumanGuardFist({
    forearmRadius,
    forearm,
    leading: side === lead ? 1 : 0,
    boxing: style === "boxing",
  });
  const glove: IGlove = prepareHumanGuardGlove(
    (left ? sockets.fistLeft : sockets.fistRight).point,
  );
  const drop: IAutoMovieVector3 = { x: 0, y: -0.8 * upperArm, z: 0 };
  const ahead: number = 0.5 * upperArm;
  const jawAt: ReturnType<
    typeof AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint
  > = AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
    jaw,
  );
  const earAt: ReturnType<
    typeof AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint
  > = AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
    ear,
  );
  return (
    bones: IAutoMovieResolvedBones,
    forward: IAutoMovieVector3,
  ): IAutoMovieHumanLimbGoal => {
    const shoulder: IAutoMovieVector3 = bones[shoulderBone]!.worldPosition;
    const knuckles: IAutoMovieVector3 = fist({
      jaw: jawAt(bones[jawBone]!),
      outward: { x: outside * forward.z, y: 0, z: -outside * forward.x },
      ear: earAt(bones[earBone]!),
      shoulder,
      forward,
    });
    return glove(
      knuckles,
      AutoMovieCoreVector3.add(
        shoulder,
        AutoMovieCoreVector3.add(
          drop,
          AutoMovieCoreVector3.scale(forward, ahead),
        ),
      ),
    );
  };
}
