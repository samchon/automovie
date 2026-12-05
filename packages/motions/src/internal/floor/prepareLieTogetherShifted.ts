import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Prepare a posture slid across the support: its root and every world limb
 * goal moved.
 * Parameter posture: The posture.
 * Returns: A reader of the slid posture from the slide.
 */
export function prepareLieTogetherShifted(
  posture: IAutoMovieMotionHumanPosture,
): (by: IAutoMovieVector3) => IAutoMovieMotionHumanPosture {
  // The goals the posture holds, in the order of the sites a slide can move.
  const goals: IGoal[] = [];
  for (const name of LIMBS) {
    const goal: IAutoMovieHumanLimbGoal | undefined = posture.limbs[name];
    if (goal !== undefined) goals.push({ name, goal });
  }
  return (by: IAutoMovieVector3): IAutoMovieMotionHumanPosture => {
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = {};
    for (const { name, goal } of goals)
      limbs[name] =
        goal.on !== undefined
          ? goal
          : {
              ...goal,
              point: AutoMovieEngineVector3.add(goal.point, by),
              bend: AutoMovieEngineVector3.add(goal.bend, by),
            };
    return {
      ...posture,
      root: AutoMovieEngineVector3.add(posture.root, by),
      limbs,
    };
  };
}

/**
 * A posture's limb.
 */
type Limb = keyof IAutoMovieMotionHumanPosture["limbs"];

/**
 * A limb site and the goal a posture holds there.
 */
interface IGoal {
  name: Limb;
  goal: IAutoMovieHumanLimbGoal;
}

/**
 * The limb-goal sites a translated posture can contain.
 */
const LIMBS: readonly Limb[] = ["leftArm", "rightArm", "leftLeg", "rightLeg"];
