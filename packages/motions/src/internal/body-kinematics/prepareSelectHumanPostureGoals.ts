import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePlantChain,
} from "@automovie/interface";

import { HUMAN_POSTURE_LIMBS } from "./HUMAN_POSTURE_LIMBS";
import { humanLimbChain } from "../limb-chain-placement/humanLimbChain";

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
  const ancestors: AutoMovieHumanoidBone[] = requested.flatMap(
    (bone): AutoMovieHumanoidBone[] => lineage(body, bone),
  );
  const choices = HUMAN_POSTURE_LIMBS.map((limb) => {
    const leg: boolean = limb === "leftLeg" || limb === "rightLeg";
    const chain: IAutoMoviePlantChain = humanLimbChain(limb);
    return {
      limb,
      leg,
      simple: prepareSimple(leg),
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

/**
 * A bone and every ancestor of it.
 */
function lineage(
  body: IAutoMovieMotionHumanBody,
  bone: AutoMovieHumanoidBone,
): AutoMovieHumanoidBone[] {
  const parent: AutoMovieHumanoidBone | null | undefined =
    body.bones[AutoMovieEngineBoneIndex[bone]]?.parent;
  return parent === undefined || parent === null
    ? [bone]
    : [bone, ...lineage(body, parent)];
}

/**
 * Admit only the fields whose free-world independence the selector proves.
 */
function prepareSimple(
  leg: boolean,
): (goal: IAutoMovieHumanLimbGoal) => boolean {
  return (goal: IAutoMovieHumanLimbGoal): boolean =>
    goal.elbow === undefined &&
    goal.limits === undefined &&
    goal.on === undefined &&
    goal.reference === undefined &&
    goal.seed === undefined &&
    goal.clear === undefined &&
    goal.clearExternal === undefined &&
    goal.rests === undefined &&
    goal.restsOwn === undefined &&
    goal.clearanceOn === undefined &&
    (leg || (goal.contact === undefined && goal.planted === undefined));
}
