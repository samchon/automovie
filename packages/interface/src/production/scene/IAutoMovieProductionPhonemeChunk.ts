/**
 * One phoneme chunk of a dialogue line on the line's model-native sample clock.
 *
 * A chunk of one phoneme times that phoneme. A speech model that knows the
 * duration of each phoneme, and a forced aligner, which the receipt's `aligner`
 * records, report such chunks. A chunk of several phonemes times only the whole:
 * `AutoMovieFilmSound.phonemesToVisemes` gives each an equal share and marks it
 * `estimated`.
 */
export interface IAutoMovieProductionPhonemeChunk {
  /**
   * IPA phoneme symbols in spoken order; whitespace and the stress and length
   * marks ˈ ˌ ː take no share.
   */
  phonemes: string;

  /** Inclusive model-native sample offset in the line. */
  startSample: number;

  /** Exclusive model-native sample offset in the line. */
  endSample: number;
}
