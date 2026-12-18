import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeStagePrimingWire } from "../../models/props/equipment/AutoMovieArchetypeStagePrimingWire";
import { declareStagePrimingWire } from "./declareStagePrimingWire";
import { drawHandTool } from "./drawHandTool";

/** Draw and compile a field gun's priming wire. */
export function createStagePrimingWireArchetype(
  params: AutoMovieArchetypeStagePrimingWire.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeStagePrimingWire.Affordance,
  AutoMovieArchetypeStagePrimingWire.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawHandTool("primingWire", params, seed),
  );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareStagePrimingWire(dimensions.value, params.id),
  );
}
