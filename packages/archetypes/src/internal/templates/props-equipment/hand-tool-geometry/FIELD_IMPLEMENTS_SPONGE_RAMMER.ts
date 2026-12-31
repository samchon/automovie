import { AutoMovieArchetypeUnits } from "../../../../primitives/physics/AutoMovieArchetypeUnits";

/**
 * A sponge and rammer on one ash staff, as field guns carry it (p. 129: "For
 * field-guns ... the rammer and sponge heads are on the same staff").
 */
export const FIELD_IMPLEMENTS_SPONGE_RAMMER: Readonly<
  Record<
    | "length"
    | "mass"
    | "staff"
    | "rammer"
    | "rammerDiameter"
    | "neckDiameter"
    | "sponge"
    | "spongeDiameter"
    | "loops"
    | "wool",
    number
  >
> = {
  /**
   * The finished implement's length, 77 in.
   */
  length: 77 * AutoMovieArchetypeUnits.INCH,
  /**
   * Its weight, 4.5 lb.
   */
  mass: 4.5 * AutoMovieArchetypeUnits.POUND,
  /**
   * The staff's diameter, 1.5 in.
   */
  staff: 1.5 * AutoMovieArchetypeUnits.INCH,
  /**
   * The rammer head's length, 4 in.
   */
  rammer: 4 * AutoMovieArchetypeUnits.INCH,
  /**
   * The rammer head's body diameter, 3.24 in.
   */
  rammerDiameter: 3.24 * AutoMovieArchetypeUnits.INCH,
  /**
   * The diameter of the rammer head's neck, 2.5 in.
   */
  neckDiameter: 2.5 * AutoMovieArchetypeUnits.INCH,
  /**
   * The sponge head's length, 7.5 in.
   */
  sponge: 7.5 * AutoMovieArchetypeUnits.INCH,
  /**
   * The sponge head's diameter, 2.7 in, an inch under the 3.67 in calibre as
   * p. 128 sets it.
   */
  spongeDiameter: 2.7 * AutoMovieArchetypeUnits.INCH,
  /**
   * The woollen sponge's loops, 0.75 in long (p. 128), which stand round the
   * sponge head.
   */
  loops: 0.75 * AutoMovieArchetypeUnits.INCH,
  /**
   * The woollen sponge's weight, 0.25 lb.
   */
  wool: 0.25 * AutoMovieArchetypeUnits.POUND,
};
