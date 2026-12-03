import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanFoot,
} from "@automovie/interface";

/*
 * Companion types of kneelLiftedFoot.
 */
export namespace kneelLiftedFoot {
  /*
   * A turned foot: its leg goal and its toes' extension, degrees.
   */
  export interface IFoot {
    /*
     * The leg goal.
     */
    goal: IAutoMovieHumanLimbGoal;

    /*
     * The toes' extension, degrees.
     */
    toes: number;
  }

  /*
   * A foot point the turn keeps in place.
   */
  export type Pivot = IAutoMovieMotionHumanFoot.Point;
}
