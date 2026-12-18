import type { AutoMovieArchetypeSanitary } from "../../models/architecture/interior/AutoMovieArchetypeSanitary";
import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { createBathtubArchetype } from "./createBathtubArchetype";
import { createShowerArchetype } from "./createShowerArchetype";
import { createToiletArchetype } from "./createToiletArchetype";
import { createWashbasinArchetype } from "./createWashbasinArchetype";

/** A saved washbasin, toilet, bathtub or shower. */
export function createSanitaryArchetype(
  params: AutoMovieArchetypeSanitary.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeSanitary.Affordance,
  AutoMovieArchetypeSanitary.Dimension
> {
  switch (params.kind) {
    case "washbasin":
      return createWashbasinArchetype(params, seed);
    case "toilet":
      return createToiletArchetype(params, seed);
    case "bathtub":
      return createBathtubArchetype(params, seed);
    case "shower":
    default:
      return createShowerArchetype(params, seed);
  }
}
