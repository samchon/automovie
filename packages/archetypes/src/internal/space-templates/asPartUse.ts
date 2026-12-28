import type {
  IAutoMovieCompilerReference,
  IAutoMoviePart,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";

/** Wrap a raw part or part-model reference as an `IAutoMoviePartUse`, preserving an existing use. */
export function asPartUse(
  input: IAutoMoviePart | IAutoMovieCompilerReference<"part-model"> | IAutoMoviePartUse,
): IAutoMoviePartUse {
  if ("part" in input) return input;
  return AutoMovieArchetypePart.use(input);
}
