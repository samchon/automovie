import { AutoMovieArchetypeUnits } from "../../../core/AutoMovieArchetypeUnits";

import type { IPlate } from "./IPlate";

/**
 * A push plate's width and height, metres: a 4 by 16 in plate, a common
 * catalogue size, not read at a source.
 */
export const PLATE: Readonly<IPlate> = {
  width: 4 * AutoMovieArchetypeUnits.INCH,
  height: 16 * AutoMovieArchetypeUnits.INCH,
};
