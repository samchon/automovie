import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCello } from "../../models/music/AutoMovieArchetypeCello";
import * as createCelloArchetypeModule from "../cello/createCelloArchetype";
import { carveInstrument } from "./carveInstrument";

/** Separate the surface choice from the dimensions of both instrument and bow. */
export function createCelloArchetype(
  params: AutoMovieArchetypeCello.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeCello.Affordance, AutoMovieArchetypeCello.Dimension> {
  const { detail, ...sizes } = params;
  return carveInstrument(createCelloArchetypeModule.createCelloArchetype(sizes, seed), detail);
}
