import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeBench } from "../../../../templates/gym/AutoMovieArchetypeBench";
import { declareAdjustableBenchPart } from "./declareAdjustableBenchPart";
import { declareFlatBenchPart } from "./declareFlatBenchPart";

/** A weight bench: one with a back pad of its own is adjustable. */
export function declareBenchPart(
  input: AutoMovieArchetypeBench.PartParams = {},
): IAutoMoviePartAssembly {
  return "back" in input
    ? declareAdjustableBenchPart(input)
    : declareFlatBenchPart(input);
}
