import type { IAutoMovieMotionHumanDrinkingArm } from "@automovie/interface";

/*
 * What one lean's attempt saw of the arms it tried, for the walk.
 */
export interface IHumanDrinkingLeanMisses {
  /*
   * Forget the last attempt's arms; called when an attempt starts.
   */
  begin: () => void;

  /*
   * Show an arm the attempt tried.
   */
  see: (arm: IAutoMovieMotionHumanDrinkingArm.IArm) => void;

  /*
   * The least miss of the vessel's axis among the arms shown since the start
   * that drink, degrees; none when none drinks.
   */
  least: () => number | undefined;
}
