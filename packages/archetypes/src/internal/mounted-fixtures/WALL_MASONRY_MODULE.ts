import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/**
 * A concrete block's module with its joint, metres.
 *
 * @reference Wikipedia, Concrete masonry unit,
 *   https://en.wikipedia.org/wiki/Concrete_masonry_unit: the nominal 16 by 8 in
 *   face.
 */
export const WALL_MASONRY_MODULE: Readonly<{ length: number; height: number }> = {
  length: 16 * AutoMovieArchetypeUnits.INCH,
  height: 8 * AutoMovieArchetypeUnits.INCH,
};
