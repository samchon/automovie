import { AutoMovieEnvironmentFeature } from "../../primitives/AutoMovieEnvironmentFeature";
import type { IAutoMovieEnvironmentSpecies } from "@automovie/interface";


/**
 * The caller's tree as a species that stands by its port `base` at the stem's foot.
 *
 * A varied one turns and states the heights and trunks its plants are drawn from, which
 * the compiler narrows by the planting's variation. Any other stands as its model stands.
 */
export function declareTreeSpecies(
  { id, trunk, model, varied, footing, weight, scale }: AutoMovieEnvironmentFeature.ITreeSpecies,
): IAutoMovieEnvironmentSpecies {
  return {
    id,
    trunk,
    ...(footing === undefined ? {} : { footing }),
    ...(weight === undefined ? {} : { weight }),
    ...(scale === undefined ? {} : { scale }),
    model: model && "part" in model
      ? AutoMovieEnvironmentFeature.demand({ model, demand: { mount: "base" } })
      : model,
    turn: varied !== undefined,
    ...(varied === undefined ? {} : {
      stature: varied.stature,
      heights: varied.heights,
      trunks: varied.trunks,
    }),
  };
}
