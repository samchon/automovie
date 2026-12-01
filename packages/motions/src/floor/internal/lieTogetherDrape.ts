import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStrikingBody,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanArmTargetGoal } from "../../compose/internal/humanArmTargetGoal";
import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { trajectoryArmGoal } from "../../compose/internal/trajectoryArmGoal";
import { HumanHand } from "../../posture/internal/HumanHand";
import { StrikingBody } from "../../striking/internal/StrikingBody";
import { touchHoldRests } from "../../touch/internal/touchHoldRests";
import type { TrajectoryArmGoalLimb } from "../../compose/internal/TrajectoryArmGoalLimb";
import type { ITrajectoryArmGoalContext } from "../../compose/internal/ITrajectoryArmGoalContext";
import { prepareHumanCollidersPlaced } from "../../posture/internal/prepareHumanCollidersPlaced";
import { alignHumanHandSurface } from "../../posture/internal/alignHumanHandSurface";
import { HumanHandShape } from "../../posture/internal/HumanHandShape";
import { humanCollidersCast } from "../../posture/internal/humanCollidersCast";
import { humanAuditModelSegments } from "../../posture/internal/humanAuditModelSegments";

/*
 * The spooning body's free arm draped over its partner. The arm a spooning body
 * does not lie on otherwise hangs from its upper shoulder into the partner it
 * lies behind (its fingers met the partner's forearm 22 mm deep); here it is
 * laid, as an embrace's arms are (`embraceFromBehind`), as a declared rest: the
 * palm flat on the partner's upper arm on the side away from the floor, found
 * on the partner's own colliders by a ray in along the region's normal, the
 * fingers toward the partner's front, over the flank. The goal carries the
 * partner's every segment the audit reads (`humanAuditModelSegments`), the
 * upper arm's segment and its reachable neighbours as the ones the palm lies on
 * (`touchHoldRests`), the rest as ones the arm keeps clear of, and the arm is
 * planned as one admitted trajectory from its entry angles onto the rest
 * (`trajectoryArmGoal`), never fitted afresh each second.
 */
export namespace lieTogetherDrape {
  /*
   * The free arm's rest on the partner.
   */
  export interface IDrape {
    /*
     * The draping arm.
     */
    side: AutoMovieHumanSide;

    /*
     * The arm's limb.
     */
    limb: TrajectoryArmGoalLimb;

    /*
     * The arm's hand part, as a contact names it.
     */
    part: IAutoMovieMotionHumanContactWindow["part"];

    /*
     * The hand's palm region.
     */
    palm: AutoMovieHumanoidRegion;

    /*
     * The partner's region the palm rests on.
     */
    region: AutoMovieHumanoidRegion;

    /*
     * The arm's goal at the plan's start, world metres, with its rests and
     * obstacles.
     */
    goal: IAutoMovieHumanLimbGoal;

    /*
     * The flat hand's finger joints the palm is placed with, clinical degrees.
     */
    fingers: IAutoMovieMotionHumanPosture["joints"];
  }

  /*
   * Prepare a posture with the rest's goal and its hand flattened at a ratio:
   * the fingers laid flat as the arm reaches, so the hand lies on the partner
   * as the goal places it (a relaxed hand's curled fingers sank 24 mm into the
   * partner's arm).
   * Parameter drape: The rest.
   * Returns: A reader of the posture with the goal and the blended fingers,
   * from the lying posture and the ratio of the settle.
   */
  export function prepareWrite(
    drape: IDrape,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
  ) => IAutoMovieMotionHumanPosture {
    // The flat hand's finger joints, in the order they are blended.
    const fingers: {
      bone: AutoMovieHumanoidBone;
      to: readonly [number, number, number];
    }[] = (Object.keys(drape.fingers) as AutoMovieHumanoidBone[]).map(
      (
        bone: AutoMovieHumanoidBone,
      ): { bone: AutoMovieHumanoidBone; to: readonly [number, number, number] } => ({
        bone,
        to: drape.fingers[bone]!,
      }),
    );
    return (
      posture: IAutoMovieMotionHumanPosture,
      ratio: number,
    ): IAutoMovieMotionHumanPosture => {
      const joints: IAutoMovieMotionHumanPosture["joints"] = {
        ...posture.joints,
      };
      for (const { bone, to } of fingers) {
        const from: readonly [number, number, number] = posture.joints[
          bone
        ] ?? [0, 0, 0];
        joints[bone] = [
          from[0] + (to[0] - from[0]) * ratio,
          from[1] + (to[1] - from[1]) * ratio,
          from[2] + (to[2] - from[2]) * ratio,
        ];
      }
      return {
        ...posture,
        joints,
        limbs: { ...posture.limbs, [drape.limb]: drape.goal },
      };
    };
  }

  /*
   * The free arm's rest on a partner lying on the same side.
   * Parameter body: The spooning body.
   * Parameter settled: The body settled against the partner, its arm free.
   * Parameter side: The free arm, the one away from the floor.
   * Parameter partner: The partner's body.
   * Parameter bones: The partner's bones at the plan's start.
   * Returns: The rest.
   */
  export function solve(
    body: IAutoMovieMotionHumanBody,
    settled: IAutoMovieMotionHumanPosture,
    side: AutoMovieHumanSide,
    partner: IAutoMovieMotionHumanBody,
    bones: IAutoMovieResolvedBones,
  ): IDrape {
    function region(
      name: AutoMovieHumanoidRegion,
    ): IAutoMovieMotionHumanStrikingBody.IRegionResult {
      return StrikingBody.region(partner, bones, name);
    }
    // The partner's upper arm away from the floor.
    const upperLeft: IAutoMovieMotionHumanStrikingBody.IRegionResult =
      region("upperArmLeft");
    const upperRight: IAutoMovieMotionHumanStrikingBody.IRegionResult =
      region("upperArmRight");
    const top: AutoMovieHumanoidRegion =
      upperLeft.point.y >= upperRight.point.y
        ? "upperArmLeft"
        : "upperArmRight";
    const on: IAutoMovieMotionHumanStrikingBody.IRegionResult =
      top === "upperArmLeft" ? upperLeft : upperRight;
    const hit: IAutoMovieMotionHumanColliders.IHit | undefined =
      humanCollidersCast(
        partner,
        bones,
        AutoMovieEngineVector3.addScaled(
          on.point,
          on.normal,
          partner.measure.chestDepth,
        ),
        AutoMovieEngineVector3.scale(on.normal, -1),
        2 * partner.measure.chestDepth,
      );
    const normal: IAutoMovieVector3 = hit?.normal ?? on.normal;
    // The fingers toward the partner's front, in the palm's plane.
    const front: IAutoMovieVector3 = region("sternum").normal;
    const forward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.addScaled(
        front,
        normal,
        -AutoMovieEngineVector3.dot(front, normal),
      ),
    );
    const placed: IAutoMovieMotionHumanColliders.IPlaced[] =
      prepareHumanCollidersPlaced(
        partner,
        humanAuditModelSegments(partner),
      )(bones);
    const lies: (segment: IAutoMovieMotionHumanColliders.IPlaced) => boolean =
      touchHoldRests(partner, top, body.measure.hand)(bones);
    const goal: IAutoMovieHumanLimbGoal = humanArmTargetGoal(body, side, {
      surface: "palm",
      shape: "flat",
      point: AutoMovieEngineVector3.addScaled(
        hit?.point ?? on.point,
        normal,
        REST,
      ),
      rotation: alignHumanHandSurface(
        HumanHand.offset(body, side, "palm", "flat"),
        {
          normal: AutoMovieEngineVector3.scale(normal, -1),
          forward,
        },
      ),
      bend: AutoMovieMotionHumanBend.hang(body, settled, side, 0.2),
    });
    return {
      side,
      limb: `${side}Arm`,
      part: side === "left" ? "leftHand" : "rightHand",
      palm: side === "left" ? "palmLeft" : "palmRight",
      region: top,
      fingers: HumanHandShape(side, "flat"),
      goal: {
        ...goal,
        clear: placed.filter(
          (segment: IAutoMovieMotionHumanColliders.IPlaced): boolean =>
            !lies(segment),
        ),
        rests: placed.filter(lies),
      },
    };
  }

  /*
   * The trajectory's members beside the plan.
   */
  export interface ITrajectory {
    /*
     * The spooning body and the pose it lies down from, whose arm the trajectory
     * leaves from (ITrajectoryArmGoalContext).
     */
    context: ITrajectoryArmGoalContext;

    /*
     * The lying plan, whose posture writes the rest's goal throughout.
     */
    plan: IAutoMovieMotionHumanActionPlan;

    /*
     * The rest.
     */
    drape: IDrape;

    /*
     * When the body has settled, seconds: the arm is on the partner by then.
     */
    settle: number;

    /*
     * The partner's name.
     */
    partner: string;
  }

  /*
   * The lying plan with the free arm laid onto its rest as one trajectory, the hand
   * bearing on the partner from the settle.
   * Parameter props: The plan, the rest and the trajectory's span.
   * Returns: The traced plan.
   */
  export function trajectory(
    props: ITrajectory,
  ): IAutoMovieMotionHumanActionPlan {
    const duration: number = props.plan.duration;
    const traced: IAutoMovieMotionHumanActionPlan = trajectoryArmGoal({
      context: props.context,
      plan: props.plan,
      side: props.drape.side,
      span: {
        start: 0,
        ready: props.settle,
        relax: duration,
        end: duration,
      },
    });
    return {
      ...traced,
      contacts: [
        ...traced.contacts,
        {
          part: props.drape.part,
          kind: "bear",
          region: props.drape.palm,
          from: props.settle / duration,
          to: 1,
          support: {
            kind: "person",
            subject: props.partner,
            region: props.drape.region,
          },
        },
      ],
    };
  }
}

/*
 * How far off the partner's skin the palm rests, metres (provisional: a skin
 * contact, as `lieTogether`'s `REST`).
 */
const REST: number = 0.005;
