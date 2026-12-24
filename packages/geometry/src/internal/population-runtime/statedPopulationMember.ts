import type {
  IAutoMovieExplicitInstanceTransform,
  IAutoMoviePopulationPlacement,
} from "@automovie/interface";

/** What an explicit layout states of one member, or undefined without one. */
export function statedPopulationMember(
  population: Pick<IAutoMoviePopulationPlacement, "layout" | "blocks">,
  slot: number,
): IAutoMovieExplicitInstanceTransform | undefined {
  return population.layout.kind === "explicit" &&
    (population.blocks?.length ?? 0) === 0
    ? population.layout.transforms[slot]
    : undefined;
}
