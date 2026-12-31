import type {
  IAutoMovieCompilerReference,
  IAutoMoviePart,
  IAutoMoviePartUse,
} from "@automovie/interface";


/** Wrap a raw part or part-model reference as an `IAutoMoviePartUse`, preserving an existing use. */
export function asPartUse(
  input: IAutoMoviePart | IAutoMovieCompilerReference<"part-model"> | IAutoMoviePartUse,
): IAutoMoviePartUse {
  // A missing source still belongs to this use for compiler diagnostics.
  if (input && "part" in input) return input;
  return { part: input };
}
