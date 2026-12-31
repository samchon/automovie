/**
 * End a straight span or an open path against named solids at rest.
 *
 * For each selected end cast from its adjacent point through the nominal
 * end in the enclosing frame. Use the first entering hit on the named
 * relative part path before rounding corners. Read both rays from the
 * original points. Report a missing surface or miss at that end.
 */
export interface IAutoMovieModelSurfaceEnds {
  /** Surface at the first end. Omit to keep the stated start. */
  readonly from?: string;
  /** Surface at the last end. Omit to keep the stated finish. */
  readonly to?: string;
}
