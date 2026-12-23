import type { AutoMovieViseme } from "./AutoMovieViseme";

/**
 * One phoneme of a dialogue line with its viseme and its share of the line's
 * samples.
 *
 * `AutoMovieFilmSound.phonemesToVisemes` takes the bounds of a phoneme from its
 * own chunk. Phonemes that share one chunk get equal parts of its interval, in
 * order, and are `estimated`. The bounds are on the line's model-native sample
 * clock and may be fractional.
 *
 * @todo Waits for the engine to drive the scalar channels that a model
 *   declares. Then those channels, and a table from sound to their weights,
 *   replace this type.
 */
export interface IAutoMovieProductionViseme {
  /** The phoneme's IPA symbol, as the chunk spells it. */
  phoneme: string;

  /** The phoneme's MPEG-4 viseme. */
  viseme: AutoMovieViseme;

  /**
   * Start of the phoneme's share in model-native samples from the line's first
   * sample; may be fractional.
   */
  startSample: number;

  /**
   * End of the phoneme's share, exclusive, in the same samples; after
   * `startSample`.
   */
  endSample: number;

  /**
   * True when no one timed this phoneme: the bounds are an equal part of a chunk
   * that holds several. Absent: the chunk times this phoneme alone.
   */
  estimated?: true;
}
