import type { AutoMovieExpressionPreset } from "./AutoMovieExpressionPreset";
import type { IAutoMovieBlendshapeChannel } from "./IAutoMovieBlendshapeChannel";
import type { IAutoMovieExpressionLeaving } from "./IAutoMovieExpressionLeaving";

/**
 * A facial expression at one instant: preset, intensity and nullable ARKit
 * overrides.
 *
 * `validateExpression` refuses unknown names, magnitudes outside `[0, 1]` and
 * repeated channels. The viewer clamps finite values to `[0, 1]` and treats
 * nonfinite values as zero. Between two keys every channel runs from what the
 * one face shows to what the other shows by the outgoing eased progress, and an
 * absent side is neutral. Cubic y controls may overshoot between keys, and the
 * sampler does not gate those magnitudes.
 *
 * @todo Waits for the engine to drive the scalar channels that a model
 *   declares. Then those channels, and a table from sound to their weights,
 *   replace this type.
 */
export interface IAutoMovieExpression {
  /** Coarse emotion, viseme or eye intent. */
  preset: AutoMovieExpressionPreset;

  /**
   * How strongly `preset` applies, in `[0, 1]`.
   *
   * @minimum 0
   * @maximum 1
   */
  intensity: number;

  /**
   * The preset that `preset` takes over from, while a face passes from one to
   * the other. The channels of the two add up. Absent: `preset` stands alone.
   */
  leaving?: IAutoMovieExpressionLeaving;

  /**
   * ARKit weights replacing expanded preset contributions for the same channel,
   * or null when there are no overrides; each channel at most once.
   */
  blendshapes: IAutoMovieBlendshapeChannel[] | null;
}
