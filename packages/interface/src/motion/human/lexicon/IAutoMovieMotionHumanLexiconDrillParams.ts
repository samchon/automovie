import type { IAutoMovieMotionHumanGesture } from "../authoring/IAutoMovieMotionHumanGesture";
import type { IAutoMovieMotionHumanExercise } from "../templates/activity/IAutoMovieMotionHumanExercise";
import type { IAutoMovieMotionHumanKick } from "../templates/activity/IAutoMovieMotionHumanKick";
import type { IAutoMovieMotionHumanPunch } from "../templates/activity/IAutoMovieMotionHumanPunch";
import type { IAutoMovieMotionHumanDance } from "../templates/expression/IAutoMovieMotionHumanDance";
import type { IAutoMovieMotionHumanGuard } from "../templates/interaction/IAutoMovieMotionHumanGuard";

/**
 * Open parameters of the drill lexicon family, keyed by each runtime export
 * name.
 *
 * @todo Waits for the engine to play joint values and contacts on the declared
 *   joints of any limb. Then an identifier of a declaration replaces this word.
 */
export interface IAutoMovieMotionHumanLexiconDrillParams {
  /** A lead hook. */
  hook: Omit<IAutoMovieMotionHumanPunch.IParams, "technique" | "hand">;

  /** A rear uppercut. */
  uppercut: Omit<IAutoMovieMotionHumanPunch.IParams, "technique" | "hand">;

  /** A front push kick with the lead leg, as a teep or a door kick. */
  frontKick: Omit<IAutoMovieMotionHumanKick.IParams, "technique" | "leg">;

  /** A southpaw guard. */
  southpaw: Omit<IAutoMovieMotionHumanGuard.IParams, "stance">;

  /**
   * Level a held thing at a target, as a weapon or a torch is aimed: the
   * pointing arm.
   */
  aim: Omit<IAutoMovieMotionHumanGesture.IParams, "kind" | "hold">;

  /** Squats. */
  squats: Omit<IAutoMovieMotionHumanExercise.IParams, "kind">;

  /** Jumping jacks. */
  jumpingJacks: Omit<IAutoMovieMotionHumanExercise.IParams, "kind">;

  /** A sway to music. */
  sway: Omit<IAutoMovieMotionHumanDance.IParams, "kind">;
}
