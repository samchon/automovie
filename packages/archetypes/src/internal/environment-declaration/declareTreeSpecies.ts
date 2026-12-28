import type { IAutoMovieEnvironmentSpecies } from "@automovie/interface";

import type { AutoMovieArchetypeEnvironment } from "../../environments/AutoMovieArchetypeEnvironment";
import { demandModel } from "./demandModel";

/**
 * The caller's tree as a species that stands by its port `base` at the stem's foot.
 *
 * A varied one turns and states the heights and trunks its plants are drawn from, which
 * the compiler narrows by the planting's variation. Any other stands as its model stands.
 */
export function declareTreeSpecies(
  { model, varied, ...species }: AutoMovieArchetypeEnvironment.ITreeSpecies,
): IAutoMovieEnvironmentSpecies {
  return {
    ...species,
    model: demandModel(model, { mount: "base" }),
    turn: varied !== undefined,
    ...varied,
  };
}
