import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanArmTrajectory,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBrace,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanSupportFrame } from "../../carrier/internal/HumanSupportFrame";
import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { prepareHumanArmAnglesAngles } from "../../compose/internal/AutoMovieMotionHumanArmAngles";
import { HumanPhysics } from "../../law/internal/HumanPhysics";
import { HumanHand } from "../../posture/internal/HumanHand";
import { prepareResolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import type { braceBody } from "./braceBody";
import { gestureHands } from "./gestureHands";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";

/*
 * A brace's arms and its plan (`brace.plan`): each palm's goal ahead of the
 * sternum along the force, out to the shoulder, facing the force or turned up
 * to receive a body, the arms rising from the entry's to hold the palms there
 * as one trajectory planned clear of the body (`gestureHands.planned`), the
 * feet's plants, and the plan writing the arms on the body posture. Read from
 * the plan's context, body, force line, stepping foot, timing and body
 * posture.
 * Parameter scope: What the plan's arms are planned from.
 * Returns: The planned arms and the plan.
 */
export function braceArms(scope: braceArms.IScope): braceArms.IArms {
  const {
    context,
    body,
    m,
    p,
    duration,
    toward,
    left,
    back,
    swing,
    events,
    window,
    bodyAt,
    SET,
    AHEAD,
    SPREAD,
    RECEIVE,
    ELBOW_OUT,
  }: braceArms.IScope = scope;
  // Each palm's goal at a second: ahead of the sternum along the force by
  // the reach share of the arm, out to the shoulder, at the sternum's
  // height (lower to receive a body), so the goal stands clear of the
  // chest's surface however far the trunk leans.
  const catching: boolean = p.kind === "catchBody";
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
  function requests(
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
  }
  const entryArms: Record<
    AutoMovieHumanSide,
    IAutoMovieMotionHumanArmAngles.IAngles
  > = {
    left: prepareHumanArmAnglesAngles("left")(context.entry.pose),
    right: prepareHumanArmAnglesAngles("right")(context.entry.pose),
  };
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  function envelope(t: number): number {
    return share(Math.min(1, Math.max(0, t) / SET));
  }
  const arms: readonly IAutoMovieMotionHumanArmTrajectory.Played[] =
    gestureHands.planned(
      body,
      { start: 0, ready: SET, relax: duration, end: duration },
      [
        { side: "left", begin: entryArms.left, rest: entryArms.left },
        { side: "right", begin: entryArms.right, rest: entryArms.right },
      ],
      (
        t: number,
        _channels?: readonly AutoMovieMotionHumanChannel[],
      ): gestureHands.IPrior => {
        const posture: IAutoMovieMotionHumanPosture = bodyAt(t);
        return {
          posture,
          requests: requests(posture),
          envelope: envelope(t),
        };
      },
      envelope,
    );

  const contacts: IAutoMovieMotionHumanContactWindow[] = [
    {
      part: back === "left" ? "rightFoot" : "leftFoot",
      kind: "plant",
      start: 0,
      end: 1,
      support: HumanSupportFrame.contact(
        context,
        back === "left" ? "rightFoot" : "leftFoot",
      ),
    },
    {
      part: back === "left" ? "leftFoot" : "rightFoot",
      kind: "plant",
      start: 0,
      end: swing[0] / duration,
      support: HumanSupportFrame.contact(
        context,
        back === "left" ? "leftFoot" : "rightFoot",
      ),
    },
    {
      part: back === "left" ? "leftFoot" : "rightFoot",
      kind: "plant",
      start: swing[1] / duration,
      end: 1,
      support: HumanSupportFrame.contact(
        context,
        back === "left" ? "leftFoot" : "rightFoot",
      ),
    },
  ];
  const written: ReturnType<typeof gestureHands.prepareWritten> =
    gestureHands.prepareWritten(["left", "right"], arms);
  const planned: IAutoMovieMotionHumanActionPlan = {
    end: duration,
    events,
    ...HumanPhysics.declared(context.params, window),
    contacts,
    posture: (
      t: number,
      _channels?: readonly AutoMovieMotionHumanChannel[],
    ): IAutoMovieMotionHumanPosture => written(bodyAt(t), t),
  };

  return { arms, planned };
}

/*
 * What a brace's arms read and what they are.
 */
export namespace braceArms {
  /*
   * What a brace plan plans its arms from.
   */
  export interface IScope {
    /*
     * The action's context.
     */
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBrace.IParams>;

    /*
     * The body.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The body's measure.
     */
    m: IAutoMovieMotionHumanBody["measure"];

    /*
     * The action's parameters.
     */
    p: IAutoMovieMotionHumanBrace.IParams;

    /*
     * The brace's seconds.
     */
    duration: number;

    /*
     * The force's line toward its source, on the floor.
     */
    toward: IAutoMovieVector3;

    /*
     * The body's left, on the floor.
     */
    left: IAutoMovieVector3;

    /*
     * The foot that steps back.
     */
    back: AutoMovieHumanSide;

    /*
     * When the stepping foot leaves and lands, seconds.
     */
    swing: readonly [number, number];

    /*
     * The plan's events.
     */
    events: IAutoMovieMotionHumanActionPlan["events"];

    /*
     * The physical window.
     */
    window: IAutoMovieMotionHumanBalance.Window;

    /*
     * The posture without its arms (`braceBody`).
     */
    bodyAt: braceBody.BodyAt;

    /*
     * The lead time to the set posture, seconds (`brace.SET`).
     */
    SET: number;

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

  /*
   * The planned arms and the plan.
   */
  export interface IArms {
    /*
     * Each arm's planned trajectory, the left one first.
     */
    arms: readonly IAutoMovieMotionHumanArmTrajectory.Played[];

    /*
     * The plan.
     */
    planned: IAutoMovieMotionHumanActionPlan;
  }
}
