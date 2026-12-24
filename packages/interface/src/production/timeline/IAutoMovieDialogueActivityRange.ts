/**
 * The levels between which a speaker opens its mouth, against the loudness of
 * its own line.
 *
 * A mumbling speaker opens later and never wide, and a puppet that claps at
 * every syllable has a narrow range.
 */
export interface IAutoMovieDialogueActivityRange {
  /**
   * Decibels below the loudness of the line at which the mouth is closed. It lies
   * above `-openAboveDb`.
   *
   * @default 27
   */
  readonly closedBelowDb?: number;

  /**
   * Decibels above the loudness of the line at which the mouth is fully open.
   *
   * @default 3
   */
  readonly openAboveDb?: number;
}
