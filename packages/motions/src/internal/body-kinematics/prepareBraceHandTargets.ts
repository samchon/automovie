import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { prepareRotation } from "../hand-placement/human-hand/prepareRotation";
import type { IHumanPoseBones } from "./IHumanPoseBones";
import type {
  IBraceHandTargets,
} from "./prepare-brace-hand-targets/IBraceHandTargets";
import { preparePoseBones } from "./preparePoseBones";
import { prepareResolveHumanPosture } from "./prepareResolveHumanPosture";

/**
 * The palms' set goals relative to the sternum, shared by the support fit
 * and the prepared arm trajectory.
 */
export function prepareBraceHandTargets(
  scope: IBraceHandTargets,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieMotionHumanArmTarget.ISided[] {
  const {
    body,
    m,
    kind,
    toward,
    left,
    AHEAD,
    SPREAD,
    RECEIVE,
    ELBOW_OUT,
  }: IBraceHandTargets = scope;
  // Each palm's goal at a second: ahead of the sternum along the force by
  // the reach share of the arm, out to the shoulder, at the sternum's
  // height (lower to receive a body), so the goal stands clear of the
  // chest's surface however far the trunk leans.
  const catching: boolean = kind === "catchBody";
  const reach: number = (m.upperArm + m.forearm) * AHEAD;
  const orientation: IAutoMovieMotionHumanHand.IOrientation = catching
    ? { fingers: toward, palm: { x: 0, y: 1, z: 0 } }
    : { fingers: { x: 0, y: 1, z: 0 }, palm: toward };
  const rotations: Record<AutoMovieHumanSide, IAutoMovieQuaternion> = {
    left: prepareRotation("left")(orientation),
    right: prepareRotation("right")(orientation),
  };
  const region: IAutoMovieMotionHumanBody["surfaces"]["regions"]["sternum"] =
    body.surfaces.regions.sternum;
  const sternumBones: readonly AutoMovieHumanoidBone[] = [region.bone];
  const readSternum: IHumanPoseBones = preparePoseBones(body, sternumBones);
  const leftOffsets: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
    left: AutoMovieEngineVector3.scale(left, m.shoulderHalfWidth * SPREAD),
    right: AutoMovieEngineVector3.scale(
      left,
      -1 * m.shoulderHalfWidth * SPREAD,
    ),
  };
  const aheadOffset: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    AutoMovieEngineVector3.scale(toward, reach),
    {
      x: 0,
      y: catching ? -RECEIVE * m.stature : 0,
      z: 0,
    },
  );
  const regionAt: number = AutoMovieEngineBoneIndex[region.bone];
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body, sternumBones);
  const place: ReturnType<
    typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
  > =
    AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
      region,
    );
  const hangs: Record<
    AutoMovieHumanSide,
    ReturnType<typeof AutoMovieMotionHumanBend.prepareHang>
  > = {
    left: AutoMovieMotionHumanBend.prepareHang(body, "left", ELBOW_OUT),
    right: AutoMovieMotionHumanBend.prepareHang(body, "right", ELBOW_OUT),
  };
  return function requests(
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanArmTarget.ISided[] {
    const pose: IAutoMoviePose = resolve(posture).pose;
    const bones: IAutoMovieResolvedBones = readSternum(pose);
    const sternum: IAutoMovieVector3 = place(bones[regionAt]!).point;
    return (["left", "right"] as const).map(
      (side: AutoMovieHumanSide): IAutoMovieMotionHumanArmTarget.ISided => ({
        side,
        surface: "palm",
        shape: "flat",
        point: AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.add(sternum, leftOffsets[side]),
          aheadOffset,
        ),
        rotation: rotations[side],
        bend: hangs[side](posture),
      }),
    );
  };
}
