import type { IAutoMovieGait } from "@automovie/interface";

/** Refuse a profile whose gaits repeat a name. */
export function assertUniqueProfileGaitNames(
  gaits: readonly IAutoMovieGait[],
): void {
  for (let i: number = 0; i < gaits.length; ++i)
    for (let k: number = 0; k < i; ++k)
      if (gaits[k]!.name === gaits[i]!.name)
        throw new Error(`duplicate profile gait name ${gaits[i]!.name}`);
}
