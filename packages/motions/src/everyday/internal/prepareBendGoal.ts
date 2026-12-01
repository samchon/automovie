import { AutoMovieEngineKinematics, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
  IAutoMoviePoseResolution,
  IAutoMovieMotionHumanResolveHumanPosture,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { humanArmTargetGoal } from "../../compose/internal/AutoMovieMotionHumanArmTarget";
import { HumanHand } from "../../posture/internal/HumanHand";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { alignHumanHandSurface } from "../../posture/internal/alignHumanHandSurface";
import { humanFrameForward } from "../../posture/internal/humanFrameForward";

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
  const regionBones: ReadonlySet<AutoMovieHumanoidBone> =
    new Set<AutoMovieHumanoidBone>(
      region === undefined ? [] : [region.bone, shoulder],
    );
  const readRegion: IHumanPoseBones | undefined =
    region === undefined ? undefined : preparePoseBones(body, regionBones);
  const palm: IAutoMovieMotionHumanHand.IFrame = HumanHand.offset(
    body,
    side,
    "palm",
    "flat",
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
    source?: IAutoMoviePoseResolution.ISource,
    projection?: IAutoMovieMotionHumanPosture.Projection | undefined,
    placed?: Bones,
  ): IAutoMovieHumanLimbGoal => {
    let point: IAutoMovieVector3 = target;
    let normal: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
    let forward: IAutoMovieVector3 = humanFrameForward(posture.yaw);
    if (region !== undefined && readRegion !== undefined) {
      let bones: Bones | undefined = placed;
      if (bones === undefined) {
        const read: IAutoMoviePoseResolution.Getter =
          prepareHumanPoseResolution(source);
        const resolved: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
          resolveHumanPosture(body, posture, undefined, {}, read, regionBones);
        bones = readRegion(resolved.pose, read());
      }
      const skin: ReturnType<typeof AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePlace> =
        AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePlace(region, bones.get(region.bone)!);
      point = skin.point;
      normal = AutoMovieEngineVector3.scale(skin.normal, -1);
      // The palm meets a carried surface from the shoulder's side. Its
      // in-plane finger direction follows the reach across that surface.
      const approach: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        point,
        bones.get(shoulder)!.worldPosition,
      );
      const tangent: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
        approach,
        normal,
        -AutoMovieEngineVector3.dot(approach, normal),
      );
      if (AutoMovieEngineVector3.dot(tangent, tangent) > 0) forward = tangent;
    }
    const bend: IAutoMovieVector3 = AutoMovieMotionHumanBend.hang(
      body,
      posture,
      side,
      reachOut,
    );
    return humanArmTargetGoal(body, side, {
      surface: "palm",
      shape: "flat",
      offset: palm.point,
      point,
      rotation: alignHumanHandSurface(palm, { normal, forward }),
      bend,
    });
  };
}

/*
 * Displayed world frames of a single resolved posture.
 */
type Bones = ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>;

/*
 * The reached wrist and palm contact in the actual lower body's frame.
 */
type Goal = (
  posture: IAutoMovieMotionHumanPosture,
  source?: IAutoMoviePoseResolution.ISource,
  projection?: IAutoMovieMotionHumanPosture.Projection | undefined,
  placed?: Bones,
) => IAutoMovieHumanLimbGoal;
