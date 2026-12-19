import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { ICreateDoorMeasuresPlate } from "./ICreateDoorMeasuresPlate";

/**
 * A push plate's width and height, metres: a 4 by 16 in plate, a common
 * catalogue size, not read at a source.
 */
export const CREATE_DOOR_MEASURES_PLATE: Readonly<ICreateDoorMeasuresPlate> = {
  width: 4 * AutoMovieArchetypeUnits.INCH,
  height: 16 * AutoMovieArchetypeUnits.INCH,
};
