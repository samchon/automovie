import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { humanCustodyUpright } from "./humanCustodyUpright";

/*
 * A posture with the hand's arm goal kept upright, when the arm is goal-led.
 */
export function humanCustodyUprightPosture(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  posture: IAutoMovieMotionHumanPosture,
  offset: IAutoMovieRigidTransform,
): IAutoMovieMotionHumanPosture {
  const limb: `${AutoMovieHumanSide}Arm` = `${side}Arm`;
  const goal: IAutoMovieHumanLimbGoal | undefined = posture.limbs[limb];
  if (goal === undefined) return posture;
  return {
    ...posture,
    limbs: { ...posture.limbs, [limb]: humanCustodyUpright(body, side, goal, offset) },
  };
}
