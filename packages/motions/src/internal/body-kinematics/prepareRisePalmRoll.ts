import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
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
import { prepareFrame as humanHandPrepareFrame } from "../hand-placement/human-hand/prepareFrame";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";
import { prepareSeatedPairDepth } from "../seated-placement/prepareSeatedPairDepth";
import type { IRoll } from "./prepare-rise-palm-roll/IRoll";
import { preparePoseBones } from "./preparePoseBones";
import { prepareResolveHumanPosture } from "./prepareResolveHumanPosture";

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
      const along: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
        bones[AutoMovieCoreBoneIndex[`${side}Hand`]]!.worldPosition,
        bones[AutoMovieCoreBoneIndex[`${side}LowerArm`]]!.worldPosition,
      );
      const tangent: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
        along,
        palm.normal,
        -AutoMovieCoreVector3.dot(along, palm.normal),
      );
      const angle: number =
        (Math.atan2(
          AutoMovieCoreVector3.dot(AutoMovieCoreVector3.cross(palm.forward, tangent), palm.normal),
          AutoMovieCoreVector3.dot(palm.forward, tangent),
        ) *
          180) /
        Math.PI;
      const palmFrame: IAutoMovieMotionHumanHand.IFrame =
        humanHandPrepareOffset(body, side, "palm", "flat")();
      rolls.push({
        limb: `${side}Arm`,
        angle,
        palm: palmFrame,
        turn: AutoMovieCoreQuaternion.prepareAxisAngle(palmFrame.normal),
      });
    }
  }
  return (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
  ): IAutoMovieMotionHumanPosture => {
    if (rolls.length === 0 || ratio <= 0) return posture;
    let changed: boolean = false;
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
    for (const { limb, angle, palm, turn } of rolls) {
      const goal: IAutoMovieHumanLimbGoal | undefined = limbs[limb];
      if (goal?.rotation === undefined) continue;
      changed = true;
      const turned: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
        goal.rotation,
        turn(angle * ratio),
      );
      const site: IAutoMovieVector3 = AutoMovieCoreVector3.add(
        goal.point,
        AutoMovieCoreQuaternion.rotateVector(goal.rotation, palm.point),
      );
      limbs[limb] = {
        ...goal,
        point: AutoMovieCoreVector3.subtract(
          site,
          AutoMovieCoreQuaternion.rotateVector(turned, palm.point),
        ),
        rotation: turned,
      };
    }
    return changed ? { ...posture, limbs } : posture;
  };
}
