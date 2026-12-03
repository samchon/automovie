import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanArmTrajectory,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { prepareHumanArmAnglesAngles } from "../../compose/internal/prepareHumanArmAnglesAngles";
import { HumanHand } from "../../posture/internal/HumanHand";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import type { braceBody } from "./braceBody";
import { gestureHands } from "./gestureHands";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";

/*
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
    left: HumanHand.prepareRotation("left")(orientation),
    right: HumanHand.prepareRotation("right")(orientation),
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

/* Prepare the arms rising from entry to the set goals and holding there. */
export function prepareBraceArms(
  scope: IBraceArms,
): ReturnType<typeof gestureHands.prepareWritten> {
  const { context, body, end, set, bodyAt, requests }: IBraceArms = scope;
  const entryArms: Record<
    AutoMovieHumanSide,
    IAutoMovieMotionHumanArmAngles.IAngles
  > = {
    left: prepareHumanArmAnglesAngles("left")(context.entry.pose),
    right: prepareHumanArmAnglesAngles("right")(context.entry.pose),
  };
  const {
    share,
  }: ReturnType<typeof AutoMovieEngineMotionSampling.prepareMinimumJerk> =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  function envelope(t: number): number {
    return share(t / set);
  }
  const arms: readonly IAutoMovieMotionHumanArmTrajectory.Played[] =
    gestureHands.planned(
      body,
      { start: 0, ready: set, relax: end, end },
      [
        { side: "left", begin: entryArms.left, rest: entryArms.left },
        { side: "right", begin: entryArms.right, rest: entryArms.right },
      ],
      (t: number): gestureHands.IPrior => {
        const posture: IAutoMovieMotionHumanPosture = bodyAt(t);
        return {
          posture,
          requests: requests(posture),
          envelope: envelope(t),
        };
      },
      envelope,
    );

  return gestureHands.prepareWritten(["left", "right"], arms);
}

/* The fixed stages of a brace's arm trajectory. */
interface IBraceArms {
  /*
   * The action's context.
   */
  context: IAutoMovieMotionHumanActionContext;

  /*
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /* The end and set key on the action's clock. */
  end: number;
  set: number;

  /* The posture before and the targets for the arm fit. */
  bodyAt: braceBody.BodyAt;
  requests: ReturnType<typeof prepareBraceHandTargets>;
}

/* The fixed geometry of the palms' set goals. */
interface IBraceHandTargets {
  body: IAutoMovieMotionHumanBody;

  /*
   * The body's measure.
   */
  m: IAutoMovieMotionHumanBody["measure"];

  /*
   * The kind of brace, which sets the orientation and height of the palms.
   */
  kind: IAutoMovieMotionHumanBase.IBrace["kind"];

  /*
   * The force's line toward its source, on the floor.
   */
  toward: IAutoMovieVector3;

  /*
   * The body's left, on the floor.
   */
  left: IAutoMovieVector3;

  /*
   * How far ahead of the sternum the palms come (`brace.AHEAD`).
   */
  AHEAD: number;

  /*
   * How far out from the sternum each palm stands (`brace.SPREAD`).
   */
  SPREAD: number;

  /*
   * How far below the sternum the palms receive a body (`brace.RECEIVE`).
   */
  RECEIVE: number;

  /*
   * The elbows' outward hint (`brace.ELBOW_OUT`).
   */
  ELBOW_OUT: number;
}
