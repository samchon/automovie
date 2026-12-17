import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  prepareResolveHumanPosture,
} from "../../body-kinematics/prepareResolveHumanPosture";
import { prepareHumanFootPivot } from "../../foot-support/prepareHumanFootPivot";
import {
  prepareHumanFootOffset,
} from "../../jump/prepareHumanFootOffset";
import { prepareStrikingTrunkBones } from "../../striking-body/prepareStrikingTrunkBones";
import { prepareDirectArmIk } from "../../support-contacts/prepareDirectArmIk";
import { prepareDirectLegIk } from "../../support-contacts/prepareDirectLegIk";
import type { ICrawlChain } from "./ICrawlChain";
import type { ICrawlChainShape } from "./ICrawlChainShape";
import { INCHWORM_KNEE_FLEXION } from "./INCHWORM_KNEE_FLEXION";
import { humanFrameForward } from "./humanFrameForward";
import { prepareCrawlLaidPalms } from "./prepareCrawlLaidPalms";
import { prepareCrawlRootForHips } from "./prepareCrawlRootForHips";
import { prepareCrawlTrunkPosture } from "./prepareCrawlTrunkPosture";
import { prepareHumanFrame } from "./prepareHumanFrame";

/**
 * Prepare unchanged body/chain/floor geometry for the inchworm's stance
 * preferences. Each placement still builds four actual limb goals and
 * resolves the complete posture; only frame and sole prerequisites share.
 * Parameter body: The unchanged body and its foot/hand geometry.
 * Parameter chain: The fixed standing-source planar chain.
 * Parameter frame: Fixed world-metre floor origin and degree heading.
 * Parameter laid: The existing fixed palm reader, or its original preparation
 * when absent.
 * Returns: A fresh clinical-posture builder for current local-metre
 * foot-ball and wrist coordinates.
 */
export function prepareInchwormCrawlPose(
  body: IAutoMovieMotionHumanBody,
  chain: ICrawlChain,
  frame: IAutoMovieMotionHumanFrame,
  laid: ReturnType<typeof prepareCrawlLaidPalms> = prepareCrawlLaidPalms(
    body,
    humanFrameForward(frame.yaw),
  ),
): (
  feet: Record<AutoMovieHumanSide, number>,
  wrists: Record<AutoMovieHumanSide, number>,
) => IAutoMovieMotionHumanLieDown.IPose {
  const DEG: number = 180 / Math.PI;
  const sides: readonly ["left", "right"] = ["left", "right"];
  const yaw: number = frame.yaw;
  const floor: ReturnType<typeof prepareHumanFrame> =
    prepareHumanFrame(frame);
  const knee: number = INCHWORM_KNEE_FLEXION * body.measure.shank;
  const pivots: Record<
    AutoMovieHumanSide,
    ReturnType<ReturnType<typeof prepareHumanFootPivot>>
  > = {
    left: prepareHumanFootPivot(body, "left", "mtp")({ x: 0, y: 0, z: 0 }, yaw),
    right: prepareHumanFootPivot(body, "right", "mtp")(
      { x: 0, y: 0, z: 0 },
      yaw,
    ),
  };
  const contacts: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
    left: prepareHumanFootOffset(body, "left", "mtp")(),
    right: prepareHumanFootOffset(body, "right", "mtp")(),
  };
  const rootFor: ReturnType<typeof prepareCrawlRootForHips> =
    prepareCrawlRootForHips(body);
  const posed: ReturnType<typeof prepareCrawlTrunkPosture> =
    prepareCrawlTrunkPosture(body, yaw);
  const trunkBones = prepareStrikingTrunkBones(body, [
    "hips",
    "spine",
    "chest",
    "upperChest",
    "leftUpperLeg",
    "leftLowerLeg",
    "rightUpperLeg",
    "rightLowerLeg",
    "leftShoulder",
    "leftUpperArm",
    "rightShoulder",
    "rightUpperArm",
  ]);
  const directLeg = prepareDirectLegIk(body);
  const directArm = prepareDirectArmIk(body, 15);
  let resolve: ReturnType<typeof prepareResolveHumanPosture> | undefined;
  return (
    feet: Record<AutoMovieHumanSide, number>,
    wrists: Record<AutoMovieHumanSide, number>,
  ): IAutoMovieMotionHumanLieDown.IPose => {
    const shape: ICrawlChainShape = chain.shape(
      (feet.left + feet.right) / 2,
      (wrists.left + wrists.right) / 2,
    );
    const pitch: number =
      Math.atan2(
        shape.shoulders.u - shape.hips.u,
        shape.shoulders.v - shape.hips.v,
      ) *
        DEG -
      chain.lean;
    const target: IAutoMovieMotionHumanPosture = posed(pitch, 0, 1, 0);
    const posture: IAutoMovieMotionHumanPosture = {
      ...target,
      root: rootFor(
        target,
        floor.point({ x: 0, y: shape.hips.v, z: shape.hips.u }),
      ),
      limbs: {},
      joints: { ...target.joints },
    };
    const kneeY: number =
      (shape.hips.v + shape.ankle.v) / 2 - knee * Math.cos(shape.lam / DEG);
    const kneeZ: number =
      (shape.hips.u + shape.ankle.u) / 2 + knee * Math.sin(shape.lam / DEG);
    for (const side of sides) {
      const placement: IAutoMovieMotionHumanFoot.IPlacement = pivots[side](
        -shape.heel,
        floor.point({
          x: chain.balls[side].x,
          y: chain.balls[side].y,
          z: feet[side],
        }),
      );
      posture.limbs[`${side}Leg`] = {
        point: placement.ankle,
        rotation: placement.rotation,
        bend: floor.point({
          x: chain.balls[side].x,
          y: kneeY,
          z: kneeZ,
        }),
        contact: { ...contacts[side] },
      };
      posture.joints[`${side}Toes`] = [shape.heel, 0, 0];
    }
    function palm(side: AutoMovieHumanSide): IAutoMovieVector3 {
      return floor.point({
        x: chain.palms[side],
        y: 0,
        z: wrists[side] - chain.wrists[side].z,
      });
    }
    const placed: IAutoMovieMotionHumanPosture = laid(posture, {
      left: palm("left"),
      right: palm("right"),
    });
    const bones = trunkBones({ ...placed, limbs: {} });
    const directJoints: IAutoMovieMotionHumanPosture["joints"] = {
      ...placed.joints,
    };
    const remainingLimbs: IAutoMovieMotionHumanPosture["limbs"] = {};
    let hasRemaining: boolean = false;
    for (const side of sides) {
      const legGoal = placed.limbs[`${side}Leg`];
      if (
        legGoal !== undefined &&
        (legGoal.rotation === undefined ||
          legGoal.bend === undefined ||
          !directLeg(side, bones, legGoal.point, legGoal.rotation, legGoal.bend, directJoints))
      ) {
        remainingLimbs[`${side}Leg`] = legGoal;
        hasRemaining = true;
      }
      const armGoal = placed.limbs[`${side}Arm`];
      if (
        armGoal !== undefined &&
        (armGoal.rotation === undefined ||
          armGoal.bend === undefined ||
          !directArm(side, bones, armGoal.point, armGoal.rotation, armGoal.bend, directJoints))
      ) {
        remainingLimbs[`${side}Arm`] = armGoal;
        hasRemaining = true;
      }
    }
    if (!hasRemaining)
      return { pitch: posture.pitch, roll: 0, joints: directJoints };
    const joints: IAutoMovieMotionHumanLieDown.IPose["joints"] = {};
    for (const j of (resolve ??= prepareResolveHumanPosture(body))({
      ...placed,
      joints: directJoints,
      limbs: remainingLimbs,
    }).pose.joints)
      joints[j.bone] = [j.flexion ?? 0, j.abduction ?? 0, j.twist ?? 0];
    return { pitch: posture.pitch, roll: 0, joints };
  };
}
