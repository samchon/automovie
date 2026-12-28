import type { IAutoMoviePart, IAutoMoviePartAssembly } from "@automovie/interface";

/** The assembly with another part in one of its uses, which it joins by the same ports. */
export function fillUse(
  assembly: IAutoMoviePartAssembly,
  use: string,
  filling: IAutoMoviePart,
): IAutoMoviePartAssembly {
  return {
    ...assembly,
    uses: { ...assembly.uses, [use]: { ...assembly.uses[use]!, part: filling } },
  };
}
