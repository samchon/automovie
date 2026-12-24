import type { IAutoMovieProductionPhonemeChunk } from "../scene/IAutoMovieProductionPhonemeChunk";

/** Inputs of timing a line's phonemes and mapping them to visemes. */
export namespace IAutoMovieProductionPhonemesToVisemes {
  /**
   * A line's phoneme chunks on its model-native sample clock.
   *
   * `AutoMovieFilmSound.phonemesToVisemes` gives a phoneme the interval of its
   * chunk, or an equal share of it where the chunk holds several, and reads its
   * mouth shape from its articulation. It passes over a chunk whose interval is not
   * increasing and a letter outside the alphabet, and a finding names the chunk and
   * the symbol. Chunk order and nonoverlap are the receipt admission's checks.
   */
  export interface IProps {
    /** Borrowed chunks in spoken order. */
    chunks: readonly IAutoMovieProductionPhonemeChunk[];
  }
}
