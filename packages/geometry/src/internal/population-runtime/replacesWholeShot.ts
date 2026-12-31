import type { IAutoMoviePopulationDesign } from "@automovie/interface";

/** Whether a hero states no time, so its slot is never an anonymous member. */
export function replacesWholeShot(
  hero: Pick<IAutoMoviePopulationDesign.IHero, "from" | "to">,
): boolean {
  return hero.from === undefined && hero.to === undefined;
}
