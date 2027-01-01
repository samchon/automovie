import type { AutoMovieArchetypeCue } from "../../../templates/sport/equipment/AutoMovieArchetypeCue";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

export const CUE_REFERENCE: Readonly<Record<AutoMovieArchetypeCue.Shape, number>> = {
  length: 58 * AutoMovieArchetypeUnits.INCH,
  buttLength: 29 * AutoMovieArchetypeUnits.INCH,
  joint: 0.0215,
  collar: 0.02,
  pin: 0.008,
  taper: 0.3,
  ferrule: 0.019,
  leather: 0.006,
};
