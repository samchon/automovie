import type { IAutoMovieGait, IAutoMovieModel } from "@automovie/interface";

export function modelGaits(
  model: Pick<IAutoMovieModel, "profiles">,
): readonly IAutoMovieGait[] {
  for (const profile of model.profiles ?? []) {
    const gaits: readonly IAutoMovieGait[] = profile.gaits ?? [];
    if (gaits.length !== 0) return gaits;
  }
  return [];
}
