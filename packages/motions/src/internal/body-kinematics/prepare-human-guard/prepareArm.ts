import type {
  IAutoMovieMotionHumanBody,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanGuard,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieVector3,
  IAutoMovieResolvedBones,
  IAutoMovieHumanLimbGoal,
} from "@automovie/interface";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IArm } from "./IArm";
import type { IFist } from "./IFist";
import { prepareHumanGuardFist } from "./prepareHumanGuardFist";
import type { IGlove } from "./IGlove";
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
  const jawBone: number = AutoMovieEngineBoneIndex[jaw.bone];
  const earBone: number = AutoMovieEngineBoneIndex[ear.bone];
  const shoulderBone: number = left
    ? AutoMovieEngineBoneIndex.leftUpperArm
    : AutoMovieEngineBoneIndex.rightUpperArm;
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
    typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint
  > = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
    jaw,
  );
  const earAt: ReturnType<
    typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint
  > = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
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
      AutoMovieEngineVector3.add(
        shoulder,
        AutoMovieEngineVector3.add(
          drop,
          AutoMovieEngineVector3.scale(forward, ahead),
        ),
      ),
    );
  };
}
