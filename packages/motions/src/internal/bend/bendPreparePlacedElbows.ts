import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieMotionHumanBend } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanBend";
import { preparePlace as humanHandPreparePlace } from "../hand-placement/human-hand/preparePlace";
import { prepareResolveHumanTrunk } from "../trunk-pose/prepareResolveHumanTrunk";
import { prepareElbowCircle } from "./prepareElbowCircle";

/**
 * Place elbows on the two-bone circles of the hands' current goals, toward
 * directions in the chest frame. A wrist outside its reach keeps its hint.
 */
export function bendPreparePlacedElbows(
  body: IAutoMovieMotionHumanBody,
  arms: readonly AutoMovieMotionHumanBend.IPlacedElbow[],
  surface: IAutoMovieMotionHumanHand.Surface,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieMotionHumanPosture {
  const elbowOn = prepareElbowCircle(
    body.measure.upperArm,
    body.measure.forearm,
  );
  const resolveTrunk = prepareResolveHumanTrunk(body);
  const reaches = arms.map(
    ({ side, direction }: AutoMovieMotionHumanBend.IPlacedElbow) => ({
      limb: side === "left" ? "leftArm" as const : "rightArm" as const,
      shoulder: side === "left"
        ? AutoMovieCoreBoneIndex.leftUpperArm
        : AutoMovieCoreBoneIndex.rightUpperArm,
      place: humanHandPreparePlace(body, side, surface, "relaxed"),
      direction,
    }),
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture => {
    const trunk: IAutoMovieResolvedBones = resolveTrunk(posture);
    const chest: IAutoMovieQuaternion = trunk[AutoMovieCoreBoneIndex.chest]!.worldRotation;
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
    for (const reach of reaches) {
      const goal: IAutoMovieHumanLimbGoal | undefined = limbs[reach.limb];
      if (goal === undefined || goal.rotation === undefined) continue;
      const shoulder: IAutoMovieVector3 = trunk[reach.shoulder]!.worldPosition;
      const wrist: IAutoMovieVector3 = reach.place(
        goal.point,
        goal.rotation,
      ).point;
      const outward: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
        AutoMovieCoreQuaternion.rotateVector(chest, reach.direction),
      );
      const elbow: IAutoMovieVector3 | undefined = elbowOn(
        shoulder,
        wrist,
        outward,
      );
      if (elbow !== undefined)
        limbs[reach.limb] = { ...goal, bend: elbow, elbow: "placed" };
    }
    return { ...posture, limbs };
  };
}
