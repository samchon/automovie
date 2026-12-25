import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { ICreateDoorMeasuresPlate } from "./ICreateDoorMeasuresPlate";

/** Estimated width and height of a push plate, metres. */
export const CREATE_DOOR_MEASURES_PLATE: Readonly<ICreateDoorMeasuresPlate> = {
  width: 4 * AutoMovieArchetypeUnits.INCH,
  height: 16 * AutoMovieArchetypeUnits.INCH,
};
