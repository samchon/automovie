import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSanitary } from "../../models/architecture/interior/AutoMovieArchetypeSanitary";
import { createBathtubArchetype } from "./createBathtubArchetype";
import { createKitchenSinkArchetype } from "./createKitchenSinkArchetype";
import { createShowerArchetype } from "./createShowerArchetype";
import { createToiletArchetype } from "./createToiletArchetype";
import { createWashbasinArchetype } from "./createWashbasinArchetype";

/** A saved washbasin, kitchen sink, toilet, bathtub or shower. */
export function createSanitaryArchetype(
  params: AutoMovieArchetypeSanitary.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSanitary.Affordance,
  AutoMovieArchetypeSanitary.Dimension
> {
  switch (params.kind) {
    case "washbasin":
      return createWashbasinArchetype(params, seed);
    case "kitchenSink":
      return createKitchenSinkArchetype(params, seed);
    case "toilet":
      return createToiletArchetype(params, seed);
    case "bathtub":
      return createBathtubArchetype(params, seed);
    case "shower":
      return createShowerArchetype(params, seed);
  }
}
