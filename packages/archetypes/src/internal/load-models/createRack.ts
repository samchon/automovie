import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeRack } from "../../models/gym/AutoMovieArchetypeRack";
import { RACK_BANDS } from "./RACK_BANDS";
import { RACK_UNITS } from "./RACK_UNITS";
import { declareRack } from "./declareRack";

/** Draw and compile a squat rack. */
export function createRack(
  params: AutoMovieArchetypeRack.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeRack.Affordance,
  AutoMovieArchetypeRack.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeRack.Dimension,
    { kind: AutoMovieArchetypeRack.Kind }
  >({
    family: "rack",
    units: RACK_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: { squat: { bands: RACK_BANDS.squat } },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareRack(dimensions.value, params.id));
}
