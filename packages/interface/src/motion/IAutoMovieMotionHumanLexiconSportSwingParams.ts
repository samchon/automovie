import type { IAutoMovieMotionHumanLexiconPrecisionSportParams } from "./IAutoMovieMotionHumanLexiconPrecisionSportParams";
import type { IAutoMovieMotionHumanSword } from "./IAutoMovieMotionHumanSword";
import type { IAutoMovieMotionHumanSwordGuard } from "./IAutoMovieMotionHumanSwordGuard";

/**
 * Open parameters of the sportSwing lexicon family, keyed by each runtime
 * export name: the precision strokes that meet a real ball with a held bat,
 * racket, club, stick or cue, or the bare hand, and three blade-work rows kept
 * only for the scenes that still call them.
 */
export interface IAutoMovieMotionHumanLexiconSportSwingParams extends IAutoMovieMotionHumanLexiconPrecisionSportParams {
  /**
   * A bunt: the bat held level before the body in both hands. Kept only for
   * the scenes that still call it; use `baseballBunt`.
   */
  bunt: Omit<IAutoMovieMotionHumanSwordGuard.IParams, "guard" | "hands">;

  /**
   * A golf putt as a level cut along the ground line. Kept only for the
   * scenes that still call it; use `golfPutt`.
   */
  putt: Omit<IAutoMovieMotionHumanSword.ICut, "from" | "hands">;

  /**
   * A volleyball spike as the open hand brought down from overhead. Kept only
   * for the scenes that still call it; use `volleyballSpike`.
   */
  spike: Omit<IAutoMovieMotionHumanSword.ICut, "from">;
}
