import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/**
 * What a cymbal has whose author does not state it, in metres and degrees. The felt and the
 * rock are estimates.
 *
 * @reference [Zildjian, Drum Method, lesson 11](https://ae.zildjian.com/wp-content/uploads/Zildjian_Drum_Method_Lesson_11.pdf):
 *   the crash's 16 in.
 */
export const CYMBAL_DEFAULTS = {
  /** The plate's diameter. */
  diameter: 16 * AutoMovieArchetypeUnits.INCH,

  /** Thickness of the felt under the plate. */
  felt: 0.008,

  /** How far the plate rocks either way. */
  tilt: 12,
} as const;
