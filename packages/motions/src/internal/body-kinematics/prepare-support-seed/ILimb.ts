import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
} from "@automovie/interface";

import type { Limbs } from "./Limbs";

/**
 * A limb a contact rides at its end, its bones with their indices and its goal
 * in a posture's limbs.
 */
export interface ILimb {
  /**
   * Its wrist or ankle.
   */
  end: AutoMovieHumanoidBone;
  endAt: number;

  /**
   * Its elbow or knee.
   */
  middle: AutoMovieHumanoidBone;
  middleAt: number;

  /**
   * Its shoulder or hip.
   */
  start: AutoMovieHumanoidBone;
  startAt: number;
  goal: (limbs: Limbs) => IAutoMovieHumanLimbGoal | undefined;
  written: (limbs: Limbs, goal: IAutoMovieHumanLimbGoal) => Limbs;
}
