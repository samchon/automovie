import type { IAutoMovieMotion } from "../schedule/IAutoMovieMotion";
import type { IAutoMovieFootPlant } from "./IAutoMovieFootPlant";

/**
 * A foot-corrected motion and the stance runs whose targets drove its solve.
 * The targets are intent, not a certificate of zero FK residual after ROM
 * clamping; beat handoff reuses their authoritative model-frame positions.
 *
 * @todo Waits for the engine to solve a chain of any length between two ends to
 *   a required accuracy. Then that request and its remaining error replace this
 *   type.
 */
export interface IAutoMoviePlantedFeet {
  /** The corrected clip: dense keyframes at the pass sample rate. */
  motion: IAutoMovieMotion;

  /** Every pinned stance run, in detection order. */
  plants: IAutoMovieFootPlant[];
}
