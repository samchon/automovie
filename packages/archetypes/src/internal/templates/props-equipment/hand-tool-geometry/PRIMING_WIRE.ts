import { AutoMovieArchetypeUnits } from "../../../../primitives/physics/AutoMovieArchetypeUnits";

/**
 * A field gun's priming wire: its thickness, its ring and its stem, metres.
 *
 * @reference [The Ordnance Manual for the Use of the Officers of the United States Army, 1862, p. 134](https://archive.org/details/ordnancemanualfo00unitrich):
 *   iron wire 0.175 in thick, a ring 2 in across and a stem of 8 in for field guns.
 *   The weight it states is the longer garrison wire's and is not taken.
 */
export const PRIMING_WIRE = {
  wire: 0.175 * AutoMovieArchetypeUnits.INCH,
  ring: 2 * AutoMovieArchetypeUnits.INCH,
  field: 8 * AutoMovieArchetypeUnits.INCH,
} as const;
