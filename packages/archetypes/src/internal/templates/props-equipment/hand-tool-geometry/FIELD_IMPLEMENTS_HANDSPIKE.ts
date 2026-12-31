import { AutoMovieArchetypeUnits } from "../../../../primitives/physics/AutoMovieArchetypeUnits";

/**
 * A trail handspike for the field carriage, hickory.
 */
export const FIELD_IMPLEMENTS_HANDSPIKE: Readonly<
  Record<
    | "length"
    | "mass"
    | "conical"
    | "upper"
    | "lower"
    | "largest"
    | "stop"
    | "stopReach",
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
  /**
   * The far side of the iron stop from the lower end, 9 in.
   */
  stop: 9 * AutoMovieArchetypeUnits.INCH,
  /**
   * How far the stop projects from the wood, 0.3 in (p. 136).
   */
  stopReach: 0.3 * AutoMovieArchetypeUnits.INCH,
};
