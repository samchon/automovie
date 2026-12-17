import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeStagePrimingWire } from "../../props/equipment/AutoMovieArchetypeStagePrimingWire";
import { PRIMING_WIRE_BANDS } from "./PRIMING_WIRE_BANDS";
import { declareStagePrimingWire } from "./declareStagePrimingWire";

/** Draw and compile a field gun's priming wire. */
export function createStagePrimingWireArchetype(
  params: AutoMovieArchetypeStagePrimingWire.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeStagePrimingWire.Affordance,
  AutoMovieArchetypeStagePrimingWire.Dimension
> {
  const dimensions =
    AutoMovieCoreModelCompiler.draw<AutoMovieArchetypeStagePrimingWire.Dimension>(
      {
        family: "tool",
        units: { length: "m", mass: "kg" },
        seed,
        fixed: params,
        bands: PRIMING_WIRE_BANDS,
      },
    );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareStagePrimingWire(dimensions.value, params.id),
  );
}
