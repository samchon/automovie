import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeWearable } from "../../models/props/equipment/AutoMovieArchetypeWearable";
import { WEARABLE_PRODUCERS } from "./WEARABLE_PRODUCERS";

/** Build the named wearable selected by a saved recipe. */
export function createWearableArchetype(
  params: AutoMovieArchetypeWearable.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWearable.Affordance,
  AutoMovieArchetypeWearable.Dimension
> {
  switch (params.kind) {
    case "helmet":
      return WEARABLE_PRODUCERS.helmet(params, seed);
    case "hat":
      return WEARABLE_PRODUCERS.hat(params, seed);
    case "spectacles":
      return WEARABLE_PRODUCERS.spectacles(params, seed);
    case "watch":
      return WEARABLE_PRODUCERS.watch(params, seed);
  }
}
