import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeStageSpongeRammer } from "../../props/equipment/AutoMovieArchetypeStageSpongeRammer";
import { declareStageSpongeRammer } from "./declareStageSpongeRammer";
import { drawLongImplement } from "./drawLongImplement";

/** Draw and compile a field gun's sponge and rammer. */
export function createStageSpongeRammerArchetype(
  params: AutoMovieArchetypeStageSpongeRammer.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeStageSpongeRammer.Affordance,
  AutoMovieArchetypeStageSpongeRammer.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawLongImplement("spongeRammer", params, seed),
  );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareStageSpongeRammer(dimensions.value, params.id),
  );
}
