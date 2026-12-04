import type { IAutoMovieHumanOralCavitySection } from "@automovie/interface";

export function sweepAt(
  section: IAutoMovieHumanOralCavitySection,
  share: number,
): number {
  return section.x - section.sweep * share * share;
}
