import { AutoMovieArchetypeUnits } from "../../../../primitives/physics/AutoMovieArchetypeUnits";

/**
 * A worm on its ash staff.
 */
export const FIELD_IMPLEMENTS_WORM: Readonly<
  Record<
    | "length"
    | "mass"
    | "staff"
    | "iron"
    | "socket"
    | "socketDiameter"
    | "neckDiameter"
    | "branchDiameter"
    | "circle"
    | "wormMass",
    number
  >
> = {
  /**
   * The finished worm and staff's length, 72 in.
   */
  length: 72 * AutoMovieArchetypeUnits.INCH,
  /**
   * Its weight, 3.6 lb.
   */
  mass: 3.6 * AutoMovieArchetypeUnits.POUND,
  /**
   * The staff's diameter, 1.5 in.
   */
  staff: 1.5 * AutoMovieArchetypeUnits.INCH,
  /**
   * The iron worm's length with its socket, 9 in.
   */
  iron: 9 * AutoMovieArchetypeUnits.INCH,
  /**
   * The socket and neck's length, 5.5 in; the coil is the rest of the iron's
   * length.
   */
  socket: 5.5 * AutoMovieArchetypeUnits.INCH,
  /**
   * The socket's exterior diameter at its top, 1.5 in.
   */
  socketDiameter: 1.5 * AutoMovieArchetypeUnits.INCH,
  /**
   * The neck's diameter, 0.7 in.
   */
  neckDiameter: 0.7 * AutoMovieArchetypeUnits.INCH,
  /**
   * The diameter of the two branches at the neck, 0.5 in, tapering to a point.
   * Each is 13 in long from the neck to its point.
   */
  branchDiameter: 0.5 * AutoMovieArchetypeUnits.INCH,
  /**
   * The worm's exterior circle, 3 in.
   */
  circle: 3 * AutoMovieArchetypeUnits.INCH,
  /**
   * The iron worm's weight, 1.5 lb; the staff carries the rest.
   */
  wormMass: 1.5 * AutoMovieArchetypeUnits.POUND,
};
