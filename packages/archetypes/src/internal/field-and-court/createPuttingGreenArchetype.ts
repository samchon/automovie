import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePuttingGreen } from "../../models/sport/field/AutoMovieArchetypePuttingGreen";
import { declarePuttingGreen } from "./declarePuttingGreen";

/** Declare a square putting green with its cup at the centre. */
export function createPuttingGreenArchetype(
  params: AutoMovieArchetypePuttingGreen.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePuttingGreen.Affordance,
  "side"
> {
  const { hole: _hole, ...fixed } = params;
  return declarePuttingGreen(
    {
      family: "puttingGreen",
      units: { side: "m" },
      seed,
      limits: {
        side: {
          unit: "m",
          minimum: 0,
          open: "minimum",
          maximum: null,
          required: true,
          source: "Measure the square green in metres.",
        },
      },
      fixed,
    },
    params,
  );
}
