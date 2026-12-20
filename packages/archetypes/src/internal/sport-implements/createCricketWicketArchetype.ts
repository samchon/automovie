import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeCricketWicket } from "../../models/sport/field/AutoMovieArchetypeCricketWicket";
import { declareCricketWicket } from "./declareCricketWicket";

/** Declare an adult cricket wicket. */
export function createCricketWicketArchetype(
  params: AutoMovieArchetypeCricketWicket.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCricketWicket.Affordance,
  "diameter"
> {
  return declareCricketWicket({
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
  }, params);
}
