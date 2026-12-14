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
 * authored joints are already clamped/admitted by the caller. Any requested arm
 * solve, attached/reference/external goal or digit context keeps the complete
 * original fit request.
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
