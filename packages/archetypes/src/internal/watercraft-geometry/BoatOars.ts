import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";

/** The oars' share of a boat's declaration. */
export type BoatOars = Pick<
  IAutoMovieModelDeclaration<
    AutoMovieArchetypeBoat.Affordance,
    AutoMovieArchetypeBoat.Dimension
  >,
  "parts" | "fits" | "connections" | "joints" | "relations" | "sites"
>;
