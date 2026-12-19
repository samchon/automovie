import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeCricketWicket } from "../../models/sport/field/AutoMovieArchetypeCricketWicket";
import { declareCricketWicket } from "./declareCricketWicket";

/** Draw and compile an adult cricket wicket. */
export function createCricketWicketArchetype(
  params: AutoMovieArchetypeCricketWicket.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeCricketWicket.Affordance,
  "diameter"
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<"diameter">({
    family: "cricketWicket",
    units: { diameter: "m" },
    seed,
    bands: {
      diameter: AutoMovieArchetypeBand.metres(
        0.035,
        0.0381,
        "MCC Laws of Cricket 2026, Law 8.2",
      ),
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareCricketWicket(dimensions.value, params.id),
  );
}
