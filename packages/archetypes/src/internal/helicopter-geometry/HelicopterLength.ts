import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeHelicopter } from "../../models/vehicles/air/AutoMovieArchetypeHelicopter";

/** A length of a helicopter, stated or built from its dimensions. */
export type HelicopterLength = IAutoMovieModelDeclaration.IBind<
  number,
  AutoMovieArchetypeHelicopter.Dimension
>;
