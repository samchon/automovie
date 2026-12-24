import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeRelayBaton } from "../../models/sport/equipment/AutoMovieArchetypeRelayBaton";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { withReference } from "../authored-measures/withReference";
import { RELAY_BATON_REFERENCE } from "./RELAY_BATON_REFERENCE";
import { RELAY_BATON_UNITS } from "./RELAY_BATON_UNITS";
import { declareRelayBaton } from "./declareRelayBaton";

type Dimension = AutoMovieArchetypeRelayBaton.Dimension;

/** Declare a relay baton. */
export function createRelayBatonArchetype(
  params: AutoMovieArchetypeRelayBaton.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRelayBaton.Affordance,
  Dimension
> {
  return declareRelayBaton(
    withReference<Dimension>(
      {
        family: "relayBaton",
        units: RELAY_BATON_UNITS,
        seed,
        fixed: params,
        limits: authoredLimits<Dimension>(RELAY_BATON_UNITS, {
          mass: "Weigh the baton.",
        }),
        constraints: [
          {
            terms: { diameter: 1, wall: -2 },
            minimum: 0,
            reason: "The baton is a hollow tube.",
          },
        ],
      },
      RELAY_BATON_REFERENCE,
    ),
    params,
  );
}
