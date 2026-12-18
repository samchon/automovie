/**
 * Places where a string from the near end to the far one is stopped to sound one
 * equal-tempered step higher than at the place before: a fretboard from its nut to
 * its saddle. The first is the near end, an octave up is the middle, and the count
 * of places changes none of them.
 */
export interface IAutoMovieModelSpaceOctave {
  /**
   * Steps in an octave, twelve where they are semitones.
   *
   * @exclusiveMinimum 0
   */
  octave: number;
}
