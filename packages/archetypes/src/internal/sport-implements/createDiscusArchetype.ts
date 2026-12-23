import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDiscus } from "../../models/sport/equipment/AutoMovieArchetypeDiscus";
import { ruleLimit } from "../authored-measures/ruleLimit";
import { withReference } from "../authored-measures/withReference";
import { DISCUS_BANDS } from "./DISCUS_BANDS";
import { DISCUS_REFERENCE } from "./DISCUS_REFERENCE";
import { DISCUS_RULE_SOURCE } from "./DISCUS_RULE_SOURCE";
import { DISCUS_UNITS } from "./DISCUS_UNITS";
import { declareDiscus } from "./declareDiscus";

type Dimension = AutoMovieArchetypeDiscus.Dimension;

/** Declare a competition discus, the men's or the women's. */
export function createDiscusArchetype(
  params: AutoMovieArchetypeDiscus.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeDiscus.Affordance,
  Dimension
> {
  return declareDiscus(
    withReference<Dimension>(
      {
        family: "discus",
        units: DISCUS_UNITS,
        seed,
        fixed: params,
        choices: {
          kind: {
            value: params.kind,
            options: {
              men: {
                bands: DISCUS_BANDS.men,
                limits: {
                  mass: ruleLimit(
                    "kg",
                    2,
                    null,
                    `${DISCUS_RULE_SOURCE}: the men's at least 2 kg for admission`,
                  ),
                },
              },
              women: {
                bands: DISCUS_BANDS.women,
                limits: {
                  mass: ruleLimit(
                    "kg",
                    1,
                    null,
                    `${DISCUS_RULE_SOURCE}: the women's at least 1 kg for admission`,
                  ),
                },
              },
            },
          },
        },
      },
      DISCUS_REFERENCE[params.kind],
    ),
    params,
  );
}
