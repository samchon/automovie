import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeAircraft } from "../../models/vehicles/air/AutoMovieArchetypeAircraft";

/** A length of an aircraft, stated or built from its dimensions. */
export type AircraftLength = IAutoMovieModelDeclaration.IBind<
  number,
  AutoMovieArchetypeAircraft.Dimension
>;
