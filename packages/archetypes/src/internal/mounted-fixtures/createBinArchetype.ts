import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBin } from "../../models/architecture/structure/AutoMovieArchetypeBin";
import { declareDumpster } from "./declareDumpster";
import { declareWheeledBin } from "./declareWheeledBin";
import { drawDumpster } from "./drawDumpster";
import { drawWheeledBin } from "./drawWheeledBin";

/** Hand a waste container on to the builder of its kind. */
export function createBinArchetype(
  params: AutoMovieArchetypeBin.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBin.Affordance,
  AutoMovieArchetypeBin.Dimension
> {
  switch (params.kind) {
    case "wheelieBin":
      return declareWheeledBin(params, drawWheeledBin(params, seed));
    case "dumpster":
      return declareDumpster(params, drawDumpster(params, seed));
  }
}
