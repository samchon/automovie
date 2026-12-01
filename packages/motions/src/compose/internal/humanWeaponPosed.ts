import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * An arm's axis ends on posed bones: the shoulder, the elbow, the wrist, and
 * the fist's axis end one forearm radius behind the knuckles.
 * Parameter body: The arm's body.
 * Parameter bones: Its posed bones, world frame.
 * Parameter side: The arm's side.
 * Returns: The four axis ends, world metres.
 */
export function humanWeaponPosed(
  body: IAutoMovieMotionHumanBody,
  bones: IAutoMovieResolvedBones,
  side: AutoMovieHumanSide,
): IAutoMovieVector3[] {
  const hand: IAutoMovieResolvedBone =
    bones[AutoMovieEngineBoneIndex[`${side}Hand`]]!;
  const knuckles: IAutoMovieVector3 =
    AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePlace(
      body.surfaces.sockets[side === "left" ? "fistLeft" : "fistRight"],
      hand,
    ).point;
  const reach: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    knuckles,
    hand.worldPosition,
  );
  const length: number = AutoMovieEngineVector3.length(reach);
  const r: number = body.measure.forearmRadius;
  return [
    bones[AutoMovieEngineBoneIndex[`${side}UpperArm`]]!.worldPosition,
    bones[AutoMovieEngineBoneIndex[`${side}LowerArm`]]!.worldPosition,
    hand.worldPosition,
    AutoMovieEngineVector3.add(
      hand.worldPosition,
      AutoMovieEngineVector3.scale(
        reach,
        Math.max(0, length - r) / Math.max(1e-9, length),
      ),
    ),
  ];
}
