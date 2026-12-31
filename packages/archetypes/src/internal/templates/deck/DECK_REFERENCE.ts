import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

export const DECK_REFERENCE: Readonly<Record<"length" | "beam" | "plate", number>> = {
  length: 441 * AutoMovieArchetypeUnits.FOOT + 6 * AutoMovieArchetypeUnits.INCH,
  beam: 57 * AutoMovieArchetypeUnits.FOOT,
  plate: 0.02,
};
