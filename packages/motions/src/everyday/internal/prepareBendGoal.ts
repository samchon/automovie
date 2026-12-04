import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { prepareHumanArmTargetGoal } from "../../compose/internal/prepareHumanArmTargetGoal";
import { HumanHand } from "../../posture/internal/HumanHand";
import type { IHumanPoseBones } from "../../internal/body-kinematics/IHumanPoseBones";
import { humanFrameForward } from "../../internal/floor-support/crawl/humanFrameForward";
import {
  prepareAlignHumanHandSurface,
} from "../../internal/hand-kinematics/prepareAlignHumanHandSurface";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";

/*
 * Prepare a flat palm's contact frame and any carried target surface.
 */
export function prepareBendGoal(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  target: IAutoMovieVector3,
  region: IAutoMovieHumanoidSurfaces.IFrame | undefined,
  reachOut: number,
): Goal {
  const shoulder: AutoMovieHumanoidBone = `${side}UpperArm`;
  // The region's bone, and the shoulder when it is another bone.
  const regionBones: readonly AutoMovieHumanoidBone[] =
    region === undefined
      ? []
      : region.bone === shoulder
        ? [shoulder]
        : [region.bone, shoulder];
  const regionIndex: number | undefined =
    region === undefined ? undefined : AutoMovieEngineBoneIndex[region.bone];
  const shoulderIndex: number = AutoMovieEngineBoneIndex[shoulder];
  const readRegion: IHumanPoseBones | undefined =
    region === undefined ? undefined : preparePoseBones(body, regionBones);
  const palm: IAutoMovieMotionHumanHand.IFrame = HumanHand.prepareOffset(
    body,
    side,
    "palm",
    "flat",
  )();
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body, regionBones);
  const place:
    | ReturnType<
        typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
      >
    | undefined =
    region === undefined
      ? undefined
      : AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
          region,
        );
  const hang: ReturnType<typeof AutoMovieMotionHumanBend.prepareHang> =
    AutoMovieMotionHumanBend.prepareHang(body, side, reachOut);
  const align: ReturnType<typeof prepareAlignHumanHandSurface> =
    prepareAlignHumanHandSurface(palm);
  const goalOf: ReturnType<typeof prepareHumanArmTargetGoal> =
    prepareHumanArmTargetGoal(body, side);
  return (
    posture: IAutoMovieMotionHumanPosture,
    _projection?: IAutoMovieMotionHumanPosture.Projection | undefined,
    placed?: Bones,
  ): IAutoMovieHumanLimbGoal => {
    let point: IAutoMovieVector3 = target;
    let normal: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
    let forward: IAutoMovieVector3 = humanFrameForward(posture.yaw);
    if (
      region !== undefined &&
      readRegion !== undefined &&
      regionIndex !== undefined &&
      place !== undefined
    ) {
      let bones: Bones | undefined = placed;
      if (bones === undefined) {
        const resolved: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
          resolve(posture);
        bones = readRegion(resolved.pose);
      }
      const skin: IAutoMovieHumanoidSurfaces.IPlaceResult = place(
        bones[regionIndex]!,
      );
      point = skin.point;
      normal = AutoMovieEngineVector3.scale(skin.normal, -1);
      // The palm meets a carried surface from the shoulder's side. Its
      // in-plane finger direction follows the reach across that surface.
      const approach: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        point,
        bones[shoulderIndex]!.worldPosition,
      );
      const tangent: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
        approach,
        normal,
        -AutoMovieEngineVector3.dot(approach, normal),
      );
      if (AutoMovieEngineVector3.dot(tangent, tangent) > 0) forward = tangent;
    }
    const bend: IAutoMovieVector3 = hang(posture);
    return goalOf({
      surface: "palm",
      shape: "flat",
      offset: palm.point,
      point,
      rotation: align({ normal, forward }),
      bend,
    });
  };
}

/*
 * Displayed world frames of a single resolved posture.
 */
type Bones = IAutoMovieResolvedBones;

/*
 * The reached wrist and palm contact in the actual lower body's frame.
 */
type Goal = (
  posture: IAutoMovieMotionHumanPosture,
  projection?: IAutoMovieMotionHumanPosture.Projection | undefined,
  placed?: Bones,
) => IAutoMovieHumanLimbGoal;
