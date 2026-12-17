import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeStageSpongeRammer } from "../../props/equipment/AutoMovieArchetypeStageSpongeRammer";
import { FIELD_IMPLEMENTS_BANDS } from "./FIELD_IMPLEMENTS_BANDS";
import { declareStageSpongeRammer } from "./declareStageSpongeRammer";

/** Draw and compile a field gun's sponge and rammer. */
export function createStageSpongeRammerArchetype(
  params: AutoMovieArchetypeStageSpongeRammer.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeStageSpongeRammer.Affordance,
  AutoMovieArchetypeStageSpongeRammer.Dimension
> {
  const dimensions =
    AutoMovieCoreModelCompiler.draw<AutoMovieArchetypeStageSpongeRammer.Dimension>(
      {
        family: "longTool",
        units: { length: "m", shaftDiameter: "m", mass: "kg" },
        seed,
        fixed: params,
        bands: FIELD_IMPLEMENTS_BANDS.spongeRammer,
      },
    );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareStageSpongeRammer(dimensions.value, params.id),
  );
}
