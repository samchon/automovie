import type { IAutoMovieMotionHumanCarryHang } from "../templates/interaction/IAutoMovieMotionHumanCarryHang";
import type { IAutoMovieMotionHumanPushSled } from "../templates/interaction/IAutoMovieMotionHumanPushSled";
import type { IAutoMovieMotionHumanWalkParams } from "../templates/locomotion/IAutoMovieMotionHumanWalkParams";

/**
 * Open parameters of the sportCarry lexicon family, keyed by each runtime
 * export name.
 *
 * @todo Waits for the engine to play joint values and contacts on the declared
 *   joints of any limb. Then an identifier of a declaration replaces this word.
 */
export interface IAutoMovieMotionHumanLexiconSportCarryParams {
  /**
   * A farmer's walk: a slow walk with the arms still, carrying what both hands
   * took before it (a kettlebell or a dumbbell in each), so the arms hang and
   * do not swing (provisional: no arm swing, as a loaded carry is taught). The
   * composition gives where to.
   */
  farmersWalk: Omit<IAutoMovieMotionHumanWalkParams, "pace" | "armSwing">;

  /**
   * The loads of a farmer's walk held at the sides with the arms hanging,
   * performed over `farmersWalk`: the composition names the prop in each hand
   * and how long.
   */
  farmersHold: IAutoMovieMotionHumanCarryHang.IParams;

  /**
   * A sled push: the handles of a pushed load held in both hands through a slow
   * walk, the trunk leaning as measured pushers do at the handles' height.
   * The composition gives the sled and where to.
   */
  sledPush: IAutoMovieMotionHumanPushSled.IParams;
}
