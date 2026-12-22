import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeWoodworkingTool } from "../../models/props/tool/AutoMovieArchetypeWoodworkingTool";
import { createChisel } from "./createChisel";
import { createMeasuringTape } from "./createMeasuringTape";
import { createSandingBlock } from "./createSandingBlock";

/** Build one woodworking-tool kind through its own builder. */
export function createWoodworkingToolArchetype(
  params: AutoMovieArchetypeWoodworkingTool.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWoodworkingTool.Affordance,
  AutoMovieArchetypeWoodworkingTool.Dimension
> {
  switch (params.kind) {
    case "sandingBlock":
      return createSandingBlock(params, seed);
    case "measuringTape":
      return createMeasuringTape(params, seed);
    case "chisel":
      return createChisel(params, seed);
  }
}
