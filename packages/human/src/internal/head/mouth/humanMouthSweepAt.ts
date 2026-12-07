import type { IAutoMovieHumanOralCavitySection } from "@automovie/interface";

/** Forward place of a section's wall at a lateral share. */
export function humanMouthSweepAt(
  section: IAutoMovieHumanOralCavitySection,
  share: number,
): number {
  return section.x - section.sweep * share * share;
}
