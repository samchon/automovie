/**
 * The screenplay refinement tree's intent root states the film's logline and
 * theme, which every descendant refines.
 *
 * `renderScreenplay` prints these fields as the LOGLINE and THEME header. Both
 * are nonblank and equal the script's flat logline and theme.
 */
export interface IAutoMovieIntentPayload {
  /** One-sentence summary of the film. */
  logline: string;

  /** The mood or thematic intent every refinement below should serve. */
  theme: string;
}
