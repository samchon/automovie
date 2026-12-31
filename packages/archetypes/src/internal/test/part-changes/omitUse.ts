import type { IAutoMoviePartAssembly } from "@automovie/interface";

/** The assembly in which one use stands nowhere, with all else as it states it. */
export function omitUse(
  assembly: IAutoMoviePartAssembly,
  use: string,
): IAutoMoviePartAssembly {
  const { course: _course, ...stated } = assembly.uses[use]!;
  return { ...assembly, uses: { ...assembly.uses, [use]: { ...stated, copies: [] } } };
}
