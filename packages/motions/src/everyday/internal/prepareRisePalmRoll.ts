import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanHand } from "../../posture/internal/HumanHand";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { prepareSeatedPairDepth } from "./seatedPairDepth";
import { HumanColliderPlacement } from "../../posture/internal/HumanColliderPlacement";

/*
 * At seat-off, let a loaded palm turn in its tangent plane where its forearm
 * runs into the trunk. Align the fingers with the incoming forearm projected on
 * the skin, preserving the contact point and normal.
 */
export function prepareRisePalmRoll(
  body: IAutoMovieMotionHumanBody,
  peak: IAutoMovieMotionHumanPosture,
  sides: readonly AutoMovieHumanSide[],
): (
  posture: IAutoMovieMotionHumanPosture,
  share: number,
) => IAutoMovieMotionHumanPosture {
  const rolls: IRoll[] = [];
  if (sides.length > 0) {
    const bones: IAutoMovieResolvedBones = poseBones(
      body,
      resolveHumanPosture(body, peak).pose,
    );
    const placed: ReturnType<typeof HumanColliderPlacement> =
      HumanColliderPlacement(body, bones);
    for (const side of sides) {
      if (prepareSeatedPairDepth(body, `${side}LowerArm`, "spine")(placed) <= 0)
        continue;
      const palm: IAutoMovieMotionHumanHand.IFrame = HumanHand.frame(
        body,
        bones,
        side,
        "palm",
        "flat",
      );
      const along: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        bones[AutoMovieEngineBoneIndex[`${side}Hand`]]!.worldPosition,
        bones[AutoMovieEngineBoneIndex[`${side}LowerArm`]]!.worldPosition,
      );
      const tangent: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
        along,
        palm.normal,
        -AutoMovieEngineVector3.dot(along, palm.normal),
      );
      const angle: number =
        (Math.atan2(
          AutoMovieEngineVector3.dot(AutoMovieEngineVector3.cross(palm.forward, tangent), palm.normal),
          AutoMovieEngineVector3.dot(palm.forward, tangent),
        ) *
          180) /
        Math.PI;
      rolls.push({
        side,
        angle,
        palm: HumanHand.offset(body, side, "palm", "flat"),
      });
    }
  }
  return (
    posture: IAutoMovieMotionHumanPosture,
    share: number,
  ): IAutoMovieMotionHumanPosture => {
    if (rolls.length === 0 || share <= 0) return posture;
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
    for (const { side, angle, palm } of rolls) {
      const goal: IAutoMovieHumanLimbGoal | undefined = limbs[`${side}Arm`];
      if (goal?.rotation === undefined) continue;
      const turned: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        goal.rotation,
        AutoMovieEngineQuaternion.prepareAxisAngle(palm.normal)(angle * share),
      );
      const site: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        goal.point,
        AutoMovieEngineQuaternion.rotateVector(goal.rotation, palm.point),
      );
      limbs[`${side}Arm`] = {
        ...goal,
        point: AutoMovieEngineVector3.subtract(
          site,
          AutoMovieEngineQuaternion.rotateVector(turned, palm.point),
        ),
        rotation: turned,
      };
    }
    return { ...posture, limbs };
  };
}

/*
 * A loaded palm's fixed tangent turn and actual hand-local contact frame.
 */
interface IRoll {
  /*
   * The side that needs forearm clearance.
   */
  side: AutoMovieHumanSide;
  /*
   * The tangent-plane rotation from fingers toward the projected forearm,
   * degrees.
   */
  angle: number;
  /*
   * The material frame that stays on its site when the wrist turns.
   */
  palm: IAutoMovieMotionHumanHand.IFrame;
}
