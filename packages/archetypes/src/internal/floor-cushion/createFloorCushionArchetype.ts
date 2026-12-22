import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeFloorCushion } from "../../models/furniture/AutoMovieArchetypeFloorCushion";
import { createBeanBagArchetype } from "./createBeanBagArchetype";
import { createPoufArchetype } from "./createPoufArchetype";
import { createZabutonArchetype } from "./createZabutonArchetype";

/** A zabuton, a pouf or a bean bag. */
export function createFloorCushionArchetype(
  params: AutoMovieArchetypeFloorCushion.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFloorCushion.Affordance,
  AutoMovieArchetypeFloorCushion.Dimension
> {
  if (params.kind === "zabuton") return createZabutonArchetype(params, seed);
  return params.kind === "pouf"
    ? createPoufArchetype(params, seed)
    : createBeanBagArchetype(params, seed);
}
