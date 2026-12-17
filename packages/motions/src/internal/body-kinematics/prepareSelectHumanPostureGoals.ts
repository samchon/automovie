import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePlantChain,
} from "@automovie/interface";

import { humanLimbChain } from "../limb-chain-placement/humanLimbChain";
import { HUMAN_POSTURE_LIMBS } from "./HUMAN_POSTURE_LIMBS";
import { lineage } from "./prepare-select-human-posture-goals/lineage";
import {
  prepareSimple,
} from "./prepare-select-human-posture-goals/prepareSimple";

/**
 * Select world limb fits needed by explicit bone observations. All directly
 * authored joints are already clamped/admitted by the caller. Searched arms
 * keep the pair solve. A prescribed world arm needs only its own placement.
 */
export function prepareSelectHumanPostureGoals(
  body: IAutoMovieMotionHumanBody,
  requested: readonly AutoMovieHumanoidBone[],
): (
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanPosture["limbs"] {
  const paths: AutoMovieHumanoidBone[][] = requested.map(
    (bone): AutoMovieHumanoidBone[] => lineage(body, bone),
  );
  const ancestors: AutoMovieHumanoidBone[] = paths.flat();
  const arm: "leftArm" | "rightArm" | undefined = paths.length === 1 && requested[0] === "leftHand"
    ? "leftArm"
    : paths.length === 1 && requested[0] === "rightHand"
      ? "rightArm"
      : undefined;
  // The trunk is already assembled. Independent legs fit before either
  // arm, so a subsequent hand contact cannot change an observed foot.
  // Demand both legs to preserve the prefix when the first leg refuses.
  const legsOnly: boolean =
    ancestors.includes("leftUpperLeg") &&
    ancestors.includes("rightUpperLeg") &&
    paths.every((path: AutoMovieHumanoidBone[]): boolean =>
      path.includes("leftUpperLeg") || path.includes("rightUpperLeg"),
    );
  const choices = HUMAN_POSTURE_LIMBS.map((limb) => {
    const leg: boolean = limb === "leftLeg" || limb === "rightLeg";
    const chain: IAutoMoviePlantChain = humanLimbChain(limb);
    return {
      limb,
      leg,
      simple: prepareSimple(leg || legsOnly),
      // Whether a requested bone stands on the chain, or on the leg's toes.
      moves:
        ancestors.includes(chain.upper) ||
        ancestors.includes(chain.lower) ||
        ancestors.includes(chain.effector),
      toes:
        leg &&
        ancestors.includes(limb === "leftLeg" ? "leftToes" : "rightToes"),
    };
  });
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture["limbs"] => {
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = posture.limbs;
    if (posture.digits !== undefined) return limbs;
    if (arm !== undefined) {
      const goal: IAutoMovieHumanLimbGoal | undefined = limbs[arm];
      // A refused leg or earlier searched arm stops the original fit before
      // the hand. Attachments can also reorder that prefix or form a cycle.
      if (limbs.leftLeg !== undefined || limbs.rightLeg !== undefined ||
          limbs.leftArm?.on !== undefined || limbs.rightArm?.on !== undefined ||
          (arm === "rightArm" &&
            limbs.leftArm !== undefined &&
            limbs.leftArm.seed === undefined))
        return limbs;
      if (goal?.seed !== undefined && goal.reference === undefined &&
          goal.clearanceOn === undefined && goal.elbow === undefined && goal.limits === undefined &&
          goal.rests === undefined && goal.restsOwn === undefined &&
          goal.clear === undefined && goal.clearExternal === undefined)
        return { [arm]: goal };
    }
    for (const { limb, simple } of choices) {
      const goal: IAutoMovieHumanLimbGoal | undefined = limbs[limb];
      if (goal !== undefined && !simple(goal)) return limbs;
    }
    const selected: IAutoMovieMotionHumanPosture["limbs"] = {};
    for (const { limb, leg, moves, toes } of choices) {
      const goal: IAutoMovieHumanLimbGoal | undefined = limbs[limb];
      if (goal === undefined) continue;
      if (
        !moves &&
        !(toes && goal.contact !== undefined && goal.rotation !== undefined)
      )
        continue;
      if (!leg) return limbs;
      selected[limb] = goal;
    }
    return selected;
  };
}
