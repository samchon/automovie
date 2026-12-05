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
import { prepareHumanColliderPlacement } from "../collider-placement/prepareHumanColliderPlacement";
import { preparePoseBones } from "./preparePoseBones";
import { prepareResolveHumanPosture } from "./prepareResolveHumanPosture";
import { prepareSeatedPairDepth } from "../seated-placement/prepareSeatedPairDepth";
import { prepareFrame as humanHandPrepareFrame } from "../hand-placement/human-hand/prepareFrame";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";

/**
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
  ratio: number,
) => IAutoMovieMotionHumanPosture {
  const rolls: IRoll[] = [];
  if (sides.length > 0) {
    const bones: IAutoMovieResolvedBones = preparePoseBones(body)(
      prepareResolveHumanPosture(body)(peak).pose,
    );
    const placed: ReturnType<ReturnType<typeof prepareHumanColliderPlacement>> =
      prepareHumanColliderPlacement(body)(bones);
    for (const side of sides) {
      const depth: ReturnType<typeof prepareSeatedPairDepth> =
        prepareSeatedPairDepth(body, `${side}LowerArm`, "spine");
      if (depth(placed) <= 0) continue;
      const palm: IAutoMovieMotionHumanHand.IFrame = humanHandPrepareFrame(
        body,
        side,
        "palm",
        "flat",
      )(bones);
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
      const palmFrame: IAutoMovieMotionHumanHand.IFrame =
        humanHandPrepareOffset(body, side, "palm", "flat")();
      rolls.push({
        limb: `${side}Arm`,
        angle,
        palm: palmFrame,
        turn: AutoMovieEngineQuaternion.prepareAxisAngle(palmFrame.normal),
      });
    }
  }
  return (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
  ): IAutoMovieMotionHumanPosture => {
    if (rolls.length === 0 || ratio <= 0) return posture;
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
    for (const { limb, angle, palm, turn } of rolls) {
      const goal: IAutoMovieHumanLimbGoal | undefined = limbs[limb];
      if (goal?.rotation === undefined) continue;
      const turned: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        goal.rotation,
        turn(angle * ratio),
      );
      const site: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        goal.point,
        AutoMovieEngineQuaternion.rotateVector(goal.rotation, palm.point),
      );
      limbs[limb] = {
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

/**
 * A loaded palm's fixed tangent turn and actual hand-local contact frame.
 */
interface IRoll {
  /**
   * The arm that needs forearm clearance.
   */
  limb: `${AutoMovieHumanSide}Arm`;
  /**
   * The tangent-plane rotation from fingers toward the projected forearm,
   * degrees.
   */
  angle: number;
  /**
   * The material frame that stays on its site when the wrist turns.
   */
  palm: IAutoMovieMotionHumanHand.IFrame;
  /**
   * The turn about the palm's normal by an angle, degrees.
   */
  turn: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle>;
}
