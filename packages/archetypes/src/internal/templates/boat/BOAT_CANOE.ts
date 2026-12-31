import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";
import type { IBoatCanoe } from "./IBoatCanoe";

export const BOAT_CANOE: Readonly<IBoatCanoe> = {
  bow: 40 * AutoMovieArchetypeUnits.INCH,
  stern: 50 * AutoMovieArchetypeUnits.INCH,
};
