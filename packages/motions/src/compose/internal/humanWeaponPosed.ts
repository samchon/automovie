import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * An arm's axis ends on posed bones: the shoulder, the elbow, the wrist, and
 * the fist's axis end one forearm radius behind the knuckles.
 * Parameter body: The arm's body.
 * Parameter side: The arm's side.
 * Returns: The four axis ends on its posed bones, world metres.
 */
export function prepareHumanWeaponPosed(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (bones: IAutoMovieResolvedBones) => IAutoMovieVector3[] {
  const left: boolean = side === "left";
  const shoulder: number = left
    ? AutoMovieEngineBoneIndex.leftUpperArm
    : AutoMovieEngineBoneIndex.rightUpperArm;
  const elbow: number = left
    ? AutoMovieEngineBoneIndex.leftLowerArm
    : AutoMovieEngineBoneIndex.rightLowerArm;
  const wrist: number = left
    ? AutoMovieEngineBoneIndex.leftHand
    : AutoMovieEngineBoneIndex.rightHand;
  const fist: (
    bone: IAutoMovieResolvedBone,
  ) => IAutoMovieHumanoidSurfaces.IPlaceResult =
    AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
      left
        ? body.surfaces.sockets.fistLeft
        : body.surfaces.sockets.fistRight,
    );
  const r: number = body.measure.forearmRadius;
  return (bones: IAutoMovieResolvedBones): IAutoMovieVector3[] => {
    const hand: IAutoMovieResolvedBone = bones[wrist]!;
    const reach: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      fist(hand).point,
      hand.worldPosition,
    );
    const length: number = AutoMovieEngineVector3.length(reach);
    return [
      bones[shoulder]!.worldPosition,
      bones[elbow]!.worldPosition,
      hand.worldPosition,
      AutoMovieEngineVector3.add(
        hand.worldPosition,
        AutoMovieEngineVector3.scale(
          reach,
          Math.max(0, length - r) / Math.max(1e-9, length),
        ),
      ),
    ];
  };
}
