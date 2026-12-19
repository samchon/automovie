import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypePuttingGreen } from "../../models/sport/field/AutoMovieArchetypePuttingGreen";
import { declarePuttingGreen } from "./declarePuttingGreen";

/** Draw and compile a square putting green with its cup at the centre. */
export function createPuttingGreenArchetype(
  params: AutoMovieArchetypePuttingGreen.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypePuttingGreen.Affordance,
  "side"
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<"side">({
    family: "puttingGreen",
    units: { side: "m" },
    seed,
    bands: {
      side: AutoMovieArchetypeBand.metres(
        6,
        10,
        "Provisional practice putting green side, metres",
      ),
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declarePuttingGreen(dimensions.value, params.id),
  );
}
