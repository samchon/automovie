import type { AutoMovieSoundNode } from "./AutoMovieSoundNode";

/**
 * A sound that an event synthesizes, for any effect without a recording.
 *
 * A rising whistle is one oscillator with a curve of its frequency. A gust is
 * noise through a band-pass filter whose frequency and gain rise and fall. The
 * noise follows the seed of the event, so a film sounds the same each time.
 */
export interface IAutoMovieEventSoundGraph {
  /** Discriminator. */
  readonly type: "graph";

  /**
   * How long it sounds, in seconds. Its end is cut, so let a gain reach zero
   * there.
   *
   * @exclusiveMinimum 0
   */
  readonly seconds: number;

  /** The node that is heard. An amplitude of one is full scale. */
  readonly node: AutoMovieSoundNode;
}
