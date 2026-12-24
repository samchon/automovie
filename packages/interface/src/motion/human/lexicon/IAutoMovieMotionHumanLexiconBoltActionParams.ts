import type { IAutoMovieMotionHumanRelease } from "../custody/IAutoMovieMotionHumanRelease";
import type { IAutoMovieMotionHumanOperate } from "../templates/interaction/IAutoMovieMotionHumanOperate";

/**
 * Open parameters of the boltAction lexicon family, keyed by each runtime
 * export name: a bolt-action rifle's and a pistol's magazine handling.
 *
 * @todo Waits for the engine to play joint values and contacts on the declared
 *   joints of any limb. Then an identifier of a declaration replaces this word.
 */
export interface IAutoMovieMotionHumanLexiconBoltActionParams {
  /** Lift the bolt handle. */
  liftBolt: IAutoMovieMotionHumanOperate.IParams;

  /** Draw the bolt back. */
  drawBolt: IAutoMovieMotionHumanOperate.IParams;

  /** Run the bolt forward. */
  closeBolt: IAutoMovieMotionHumanOperate.IParams;

  /** Turn the bolt handle down. */
  lowerBolt: IAutoMovieMotionHumanOperate.IParams;

  /** Seat a magazine in its well. */
  seatMagazine: IAutoMovieMotionHumanOperate.IParams;

  /** Press the magazine release. */
  pressRelease: IAutoMovieMotionHumanOperate.IParams;

  /** Let the empty magazine drop. */
  dropMagazine: IAutoMovieMotionHumanRelease.IParams;
}
