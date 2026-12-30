import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";

/** The oars' share of a boat's declaration. */
export type BoatOars<
  Id extends string = AutoMovieArchetypeBoat.Affordance,
  D extends string = AutoMovieArchetypeBoat.Dimension,
> = Pick<
  IAutoMovieModelDeclaration<Id, D>,
  "parts" | "fits" | "connections" | "joints" | "relations" | "sites"
>;
