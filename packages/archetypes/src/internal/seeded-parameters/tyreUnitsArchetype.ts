import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";

export function tyreUnitsArchetype(width: number, aspect: number, rim: number): number {
  return rim * AutoMovieArchetypeUnits.INCH + (2 * width * AutoMovieArchetypeUnits.MILLIMETRE * aspect) / 100;
}
