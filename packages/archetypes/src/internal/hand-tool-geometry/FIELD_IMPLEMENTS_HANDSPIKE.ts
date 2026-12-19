import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/**
 * A trail handspike for the field carriage, hickory.
 */
export const FIELD_IMPLEMENTS_HANDSPIKE: Readonly<
  Record<
    "length" | "mass" | "conical" | "upper" | "lower" | "largest",
    number
  >
> = {
  /**
   * Its whole length, 53 in.
   */
  length: 53 * AutoMovieArchetypeUnits.INCH,
  /**
   * Its weight, 7.25 lb.
   */
  mass: 7.25 * AutoMovieArchetypeUnits.POUND,
  /**
   * The conical part at the lower end, 9.5 in long.
   */
  conical: 9.5 * AutoMovieArchetypeUnits.INCH,
  /**
   * The diameter at the upper end, 1.5 in.
   */
  upper: 1.5 * AutoMovieArchetypeUnits.INCH,
  /**
   * The diameter at the lower end, 2.2 in.
   */
  lower: 2.2 * AutoMovieArchetypeUnits.INCH,
  /**
   * The largest diameter, 3.0 in, where the conical part meets the rest.
   */
  largest: 3 * AutoMovieArchetypeUnits.INCH,
};
