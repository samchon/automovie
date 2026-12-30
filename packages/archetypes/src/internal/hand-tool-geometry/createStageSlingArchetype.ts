import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStageSling } from "../../models/props/equipment/AutoMovieArchetypeStageSling";
import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";
import { declareStageSling } from "./declareStageSling";
import { drawLongImplement } from "./drawLongImplement";

/** Declare a hand sling. */
export function createStageSlingArchetype(
  params: AutoMovieArchetypeStageSling.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageSling.Affordance,
  LongImplementDrawDimension
> {
  const { colors: _colors, matter: _matter, ...sizes } = params;
  return declareStageSling(params, drawLongImplement("sling", sizes, seed));
}
