import type { IAutoMoviePartAssembly } from "@automovie/interface";

/** Add the assembly discriminant to one composition of child occurrences. */
export function declarePartAssemble(
  input: Omit<IAutoMoviePartAssembly, "type">,
): IAutoMoviePartAssembly {
  return { ...input, type: "assembly" };
}
