import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBoat } from "../../vehicles/water/AutoMovieArchetypeBoat";

/** The oars' share of a boat's declaration. */
export type BoatOars = Pick<
  IAutoMovieModelDeclaration<AutoMovieArchetypeBoat.Affordance>,
  "parts" | "connections" | "joints" | "sites"
>;
