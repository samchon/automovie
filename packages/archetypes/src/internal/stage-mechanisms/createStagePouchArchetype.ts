import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStagePouch } from "../../models/weapons/AutoMovieArchetypeStagePouch";
import { declareCartridgeBox } from "../costume-fittings/declareCartridgeBox";

/** Declare a soldier's cartridge box. */
export function createStagePouchArchetype(
  params: AutoMovieArchetypeStagePouch.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStagePouch.Affordance,
  AutoMovieArchetypeStagePouch.Dimension
> {
  return declareCartridgeBox(params, seed);
}
