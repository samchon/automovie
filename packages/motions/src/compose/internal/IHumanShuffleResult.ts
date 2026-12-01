import type {
  AutoMovieHumanSide,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanModifier,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";

/*
 * The steps' primitives, their feet's plants, their events and the foot
 * that moved first.
 */
export interface IHumanShuffleResult {
  /*
   * The moving legs' writers.
   */
  primitives: IAutoMovieMotionHumanPrimitive[];

  /*
   * The root's carry, added over whatever places the root.
   */
  modifiers: IAutoMovieMotionHumanModifier[];

  /*
   * Each foot's plants, as shares of the act's duration.
   */
  contacts: IAutoMovieMotionHumanContactWindow[];

  /*
   * `step<k>` at the end of each repetition, as shares of the act.
   */
  events: IAutoMovieMotionEvent[];

  /*
   * The foot that moved first.
   */
  first: AutoMovieHumanSide;
}
