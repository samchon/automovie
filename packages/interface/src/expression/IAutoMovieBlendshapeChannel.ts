import type { AutoMovieFacialControlChannel } from "./AutoMovieFacialControlChannel";

/**
 * One facial channel set to a weight.
 *
 * The weight is a coefficient, not a mesh target or proof of visible
 * deformation. `applyExpression` replaces the expanded preset weight for the
 * same channel; unmatched morph names have no effect.
 *
 * @todo Waits for the engine to drive the scalar channels that a model
 *   declares. Then those channels, and a table from sound to their weights,
 *   replace this type.
 */
export interface IAutoMovieBlendshapeChannel {
  /** The channel: one of ARKit's 52, or an addition a face may lack. */
  channel: AutoMovieFacialControlChannel;

  /**
   * Activation weight in `[0, 1]`: `0` inactive, `1` full.
   *
   * @minimum 0
   * @maximum 1
   */
  weight: number;
}
