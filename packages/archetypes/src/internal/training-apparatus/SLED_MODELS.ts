import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeSled } from "../../gym/AutoMovieArchetypeSled";

/** Each read push sled's length, width and height, metres, and its mass, kilograms. */
export const SLED_MODELS: Readonly<
  Record<
    AutoMovieArchetypeSled.Model,
    Readonly<Record<"length" | "width" | "height" | "mass", number>>
  >
> = {
  Slice: {
    length: 27.5 * AutoMovieArchetypeUnits.INCH,
    width: 22.75 * AutoMovieArchetypeUnits.INCH,
    height: 37.25 * AutoMovieArchetypeUnits.INCH,
    mass: 65 * AutoMovieArchetypeUnits.POUND,
  },
  "Echo Dog": {
    length: 36.5 * AutoMovieArchetypeUnits.INCH,
    width: 25 * AutoMovieArchetypeUnits.INCH,
    height: 37.5 * AutoMovieArchetypeUnits.INCH,
    mass: 87 * AutoMovieArchetypeUnits.POUND,
  },
};
