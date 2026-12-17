import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeStageSling } from "../../props/equipment/AutoMovieArchetypeStageSling";
import { THROWERS_BANDS } from "../handheld-accessories/THROWERS_BANDS";
import { declareStageSling } from "./declareStageSling";

/** Draw and compile a hand sling. */
export function createStageSlingArchetype(
  params: AutoMovieArchetypeStageSling.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeStageSling.Affordance,
  AutoMovieArchetypeStageSling.Dimension
> {
  const dimensions =
    AutoMovieCoreModelCompiler.draw<AutoMovieArchetypeStageSling.Dimension>({
      family: "longTool",
      units: {
        length: "m",
        shaftDiameter: "m",
        pouchLength: "m",
        pouchWidth: "m",
        mass: "kg",
      },
      seed,
      fixed: params,
      bands: THROWERS_BANDS.sling,
    });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareStageSling(dimensions.value, params.id),
  );
}
