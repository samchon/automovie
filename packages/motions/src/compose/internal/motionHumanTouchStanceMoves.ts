import { checkHumanReach } from "./checkHumanReach";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanRange,
  IAutoMovieMotionHumanRise,
  IAutoMoviePoseResolution,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_BONES_SHOULDERS } from "../../posture/internal/HUMAN_BONES_SHOULDERS";
import { lowerHumanPosture } from "../../posture/internal/lowerHumanPosture";
import { poseBones } from "../../posture/internal/poseBones";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { humanLegGoal } from "./AutoMovieMotionHumanLeg";
import { humanRangeDegrees } from "./humanRangeDegrees";
import { humanRiseFoot } from "./humanRiseFoot";
import { humanRiseLift } from "./humanRiseLift";
import type { IHumanTouchStanceMovesScope } from "./IHumanTouchStanceMovesScope";
import type { IHumanTouchStanceMoves } from "./IHumanTouchStanceMoves";

/*
 * The posture moves of a touch stance
 * (`AutoMovieMotionHumanTouchStance.solve`): the working girdle lifted and the
 * heels raised, the trunk turned about its long axis, the turn toward a wrist
 * or a point off to the side, the middle of the shoulders and the raised feet
 * fitted, read from the stance's props, body, feet, working shoulder and reach
 * check.
 * Parameter scope: What the stance builds the moves from.
 * Returns: The moves.
 */
export function motionHumanTouchStanceMoves(
  scope: IHumanTouchStanceMovesScope,
): IHumanTouchStanceMoves {
  const {
    props,
    body,
    feet,
    shoulder,
  }: IHumanTouchStanceMovesScope = scope;
  // A posture with the working girdle lifted and the heels raised.
  function moved(
    posture: IAutoMovieMotionHumanPosture,
    girdle: number,
    degrees: number,
    ankles: IAutoMovieMotionHumanRise.Stance | undefined = feet,
    share: number = 1,
  ): IAutoMovieMotionHumanPosture {
    posture = props.girdles?.(posture, share) ?? posture;
    const was: readonly [number, number, number] = posture.joints[shoulder] ?? [
      0, 0, 0,
    ];
    return {
      ...posture,
      root:
        ankles === undefined || degrees === 0
          ? posture.root
          : AutoMovieEngineVector3.add(
              posture.root,
              humanRiseLift(body, ankles, degrees),
            ),
      joints:
        girdle === 0
          ? posture.joints
          : {
              ...posture.joints,
              [shoulder]: [was[0], was[1] + girdle, was[2]],
            },
    };
  }

  // The trunk turned about its long axis, the lumbar and the thoracic spine
  // each taking the share of the turn their own twist range holds.
  function twisted(
    posture: IAutoMovieMotionHumanPosture,
    degrees: number,
  ): IAutoMovieMotionHumanPosture {
    if (degrees === 0) return posture;
    const motion: IAutoMovieMotionHumanRange.Motion =
      degrees > 0 ? "external" : "internal";
    const spans: readonly number[] = TWISTED.map((bone: TwistedBone): number =>
      humanRangeDegrees(bone, motion, "full"),
    );
    const total: number = spans.reduce(
      (sum: number, span: number): number => sum + span,
      0,
    );
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...posture.joints,
    };
    TWISTED.forEach((bone: TwistedBone, k: number): void => {
      const was: readonly [number, number, number] = joints[bone] ?? [0, 0, 0];
      joints[bone] = [was[0], was[1], was[2] + (degrees * spans[k]!) / total];
    });
    return { ...posture, joints };
  }

  // The turn toward a wrist off to the side: the heading's angle to the
  // line from the shoulder to the wrist across the floor, positive toward
  // the left as the spine's twist is, within the two bones' whole range.
  function toward(posture: IAutoMovieMotionHumanPosture): number {
    const wrist: IAutoMovieVector3 = props.wrist(posture, 0);
    return angleTo(
      posture,
      checkHumanReach(
        body,
        posture,
        `${props.side}Arm`,
        wrist,
        prepareHumanPoseResolution(),
      ).root,
      wrist,
    );
  }

  // The heading's angle to the line from a point to another across the
  // floor, within the two bones' whole range.
  function angleTo(
    posture: IAutoMovieMotionHumanPosture,
    from: IAutoMovieVector3,
    point: IAutoMovieVector3,
  ): number {
    const yaw: number = (posture.yaw * Math.PI) / 180;
    const dx: number = point.x - from.x;
    const dz: number = point.z - from.z;
    const left: number = dx * Math.cos(yaw) - dz * Math.sin(yaw);
    const ahead: number = dx * Math.sin(yaw) + dz * Math.cos(yaw);
    const angle: number = (Math.atan2(left, ahead) * 180) / Math.PI;
    const range: number = TWISTED.reduce(
      (sum: number, bone: TwistedBone): number =>
        sum +
        Math.abs(
          humanRangeDegrees(
            bone,
            angle > 0 ? "external" : "internal",
            "full",
          ),
        ),
      0,
    );
    return Math.max(-range, Math.min(range, angle));
  }

  // The middle of the shoulder joints on a posture, world metres.
  function shoulders(posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 {
    const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = poseBones(
      body,
      resolveHumanPosture(body, posture).pose,
      undefined,
      HUMAN_BONES_SHOULDERS,
    );
    return AutoMovieEngineVector3.lerp(
      bones.get("leftUpperArm")!.worldPosition,
      bones.get("rightUpperArm")!.worldPosition,
      0.5,
    );
  }

  /*
   * Fits the same raised feet for the planned key and for display.
   */
  function planted(
    posture: IAutoMovieMotionHumanPosture,
    ankles: IAutoMovieMotionHumanRise.Stance,
    degrees: number,
    resolution?: IAutoMoviePoseResolution.ISource,
  ): IAutoMovieMotionHumanPosture {
    const left: IAutoMovieHumanLimbGoal = humanLegGoal(
      body,
      posture,
      "left",
      humanRiseFoot(body, "left", ankles.left, degrees),
      true,
    );
    const right: IAutoMovieHumanLimbGoal = humanLegGoal(
      body,
      posture,
      "right",
      humanRiseFoot(body, "right", ankles.right, degrees),
      true,
    );
    const raised: IAutoMovieMotionHumanPosture = {
      ...posture,
      joints: {
        ...posture.joints,
        leftToes: [degrees, 0, 0],
        rightToes: [degrees, 0, 0],
      },
      limbs: { ...posture.limbs, leftLeg: left, rightLeg: right },
    };
    return {
      ...raised,
      root: lowerHumanPosture(body, raised, undefined, resolution).root,
    };
  }
  return { moved, twisted, toward, angleTo, shoulders, planted };
}

/*
 * What the posture moves of a touch stance read and what they are.
 */

/*
 * The spine's bones a turn of the trunk toward a wrist off to the side twists:
 * the lumbar and the thoracic spine.
 */
const TWISTED: readonly TwistedBone[] = ["spine", "chest"];

/*
 * A spine bone the trunk's turn twists.
 */
type TwistedBone = "spine" | "chest";
