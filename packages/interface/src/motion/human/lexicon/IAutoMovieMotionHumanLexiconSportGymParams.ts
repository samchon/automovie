import type { IAutoMovieMotionHumanCrawl } from "../templates/locomotion/IAutoMovieMotionHumanCrawl";

/**
 * Open parameters of the sportGym lexicon family, keyed by each runtime export
 * name.
 *
 * @todo Waits for the engine to play joint values and contacts on the declared
 *   joints of any limb. Then an identifier of a declaration replaces this word.
 */
export interface IAutoMovieMotionHumanLexiconSportGymParams {
  /** A bear crawl: on the hands and the feet, the knees held off the floor. */
  bearCrawl: IAutoMovieMotionHumanCrawl.IParams;

  /**
   * Inchworms: folded, the hands walked out to a plank, the feet walked in to
   * the hands, and up.
   */
  inchworm: IAutoMovieMotionHumanCrawl.IParams;
}
