/**
 * A playing place on an instrument's string, its +X along the string from the
 * nut to the bridge and its +Y out of it.
 *
 * The compiler measures it from the instrument's fret bars. An instrument
 * without fret bars is tuned in equal temperament.
 *
 * @todo Waits for the engine to aim at a site on any link or at a point of any
 *   surface. Then that frame replaces this target.
 */
export interface IAutoMovieMotionFrameTargetString {
  /** The variant. */
  type: "string";

  /** The instrument's subject. */
  entity: string;

  /** The string's site. */
  site: string;

  /**
   * The fret a finger stops the string behind, 0 for the open string, which needs
   * no finger. The place where a hand sounds the string when absent.
   *
   * @minimum 0
   * @multipleOf 1
   */
  fret?: number;
}
