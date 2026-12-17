import type { IAutoMovieBuiltOpening } from "@automovie/interface";

export function openingFillElements(
  openings: readonly IAutoMovieBuiltOpening[],
): string[] {
  return openings.flatMap((opening): string[] =>
    opening.profile === undefined && opening.fill !== null ? [opening.fill] : [],
  );
}
