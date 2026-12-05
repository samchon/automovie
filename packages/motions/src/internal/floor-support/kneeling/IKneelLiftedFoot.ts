import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

/*
 * Companion types of kneelLiftedFoot.
 */
/**
 * A turned foot: its leg goal and its toes' extension, degrees.
 */
export interface IKneelLiftedFoot {
  /**
   * The leg goal.
   */
  goal: IAutoMovieHumanLimbGoal;

  /**
   * The toes' extension, degrees.
   */
  toes: number;
}
