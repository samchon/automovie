import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreKinematics,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanBend";
import { prepareHumanArmTargetFromWrist } from "../arm-placement/prepareHumanArmTargetFromWrist";
import { humanFrameForward } from "../floor-support/crawl/humanFrameForward";
import {
  prepareAlignHumanHandSurface,
} from "../hand-kinematics/prepareAlignHumanHandSurface";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";
import { preparePlaceHumanHandSurface } from "../hand-placement/preparePlaceHumanHandSurface";
import type { IHumanPoseBones } from "./IHumanPoseBones";
import type { Bones } from "./prepare-bend-goal/Bones";
import type { Goal } from "./prepare-bend-goal/Goal";
import { preparePoseBones } from "./preparePoseBones";
import { prepareResolveHumanPosture } from "./prepareResolveHumanPosture";

/**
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
    region === undefined ? undefined : AutoMovieCoreBoneIndex[region.bone];
  const shoulderIndex: number = AutoMovieCoreBoneIndex[shoulder];
  const readRegion: IHumanPoseBones | undefined =
    region === undefined ? undefined : preparePoseBones(body, regionBones);
  const palm: IAutoMovieMotionHumanHand.IFrame = humanHandPrepareOffset(
    body,
    side,
    "palm",
    "flat",
  )();
  const resolve: ReturnType<typeof prepareResolveHumanPosture> | undefined =
    region === undefined
      ? undefined
      : prepareResolveHumanPosture(body, regionBones);
  const place:
    | ReturnType<
        typeof AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
      >
    | undefined =
    region === undefined
      ? undefined
      : AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
          region,
        );
  const hang: ReturnType<typeof AutoMovieMotionHumanBend.prepareHang> =
    AutoMovieMotionHumanBend.prepareHang(body, side, reachOut);
  const align: ReturnType<typeof prepareAlignHumanHandSurface> =
    prepareAlignHumanHandSurface(palm);
  const wrist: ReturnType<typeof preparePlaceHumanHandSurface> =
    preparePlaceHumanHandSurface(palm.point);
  const goalOf: ReturnType<typeof prepareHumanArmTargetFromWrist> =
    prepareHumanArmTargetFromWrist(palm.point);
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
          resolve!(posture);
        bones = readRegion(resolved.pose);
      }
      const skin: IAutoMovieHumanoidSurfaces.IPlaceResult = place(
        bones[regionIndex]!,
      );
      point = skin.point;
      normal = AutoMovieCoreVector3.scale(skin.normal, -1);
      // The palm meets a carried surface from the shoulder's side. Its
      // in-plane finger direction follows the reach across that surface.
      const approach: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
        point,
        bones[shoulderIndex]!.worldPosition,
      );
      const tangent: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
        approach,
        normal,
        -AutoMovieCoreVector3.dot(approach, normal),
      );
      if (AutoMovieCoreVector3.dot(tangent, tangent) > 0) forward = tangent;
    }
    const bend: IAutoMovieVector3 = hang(posture);
    return goalOf(wrist(point, align({ normal, forward })), bend);
  };
}
