import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStageSpongeRammer } from "../../models/props/equipment/AutoMovieArchetypeStageSpongeRammer";
import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";
import { declareStageSpongeRammer } from "./declareStageSpongeRammer";
import { drawLongImplement } from "./drawLongImplement";

/** Declare a field gun's sponge and rammer. */
export function createStageSpongeRammerArchetype(
  params: AutoMovieArchetypeStageSpongeRammer.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageSpongeRammer.Affordance,
  LongImplementDrawDimension
> {
  const { build: _build, colors: _colors, squeeze: _squeeze, ...sizes } = params;
  return declareStageSpongeRammer(
    params,
    drawLongImplement("spongeRammer", sizes, seed),
  );
}
