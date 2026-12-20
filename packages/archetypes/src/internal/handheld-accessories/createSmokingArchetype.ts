import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSmoking } from "../../models/props/equipment/AutoMovieArchetypeSmoking";
import { drawSmoking } from "./drawSmoking";
import { SMOKING_PRODUCERS } from "./SMOKING_PRODUCERS";

/** Read a saved smoking prop recipe and call the producer for its kind. */
export function createSmokingArchetype(
  params: AutoMovieArchetypeSmoking.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSmoking.Affordance,
  AutoMovieArchetypeSmoking.Dimension
> {
  const kind: AutoMovieArchetypeSmoking.Kind = params.kind;
  if (!Object.hasOwn(SMOKING_PRODUCERS, kind))
    return {
      type: "model",
      location: params.location,
      id: params.id ?? String(kind),
      name: String(kind),
      draw: drawSmoking(kind, params, seed),
      parts: [],
      physics: { mass: { dimension: "mass" }, material: "composite" },
    };
  return SMOKING_PRODUCERS[kind](params, seed);
}
