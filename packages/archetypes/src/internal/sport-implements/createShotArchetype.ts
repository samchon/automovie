import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeShot } from "../../models/sport/equipment/AutoMovieArchetypeShot";
import { ruleLimit } from "../authored-measures/ruleLimit";
import { withReference } from "../authored-measures/withReference";
import { SHOT_BANDS } from "./SHOT_BANDS";
import { SHOT_REFERENCE } from "./SHOT_REFERENCE";
import { SHOT_RULE_SOURCE } from "./SHOT_RULE_SOURCE";
import { SHOT_UNITS } from "./SHOT_UNITS";
import { declareShot } from "./declareShot";

/** Declare a competition shot, the men's or the women's. */
export function createShotArchetype(
  params: AutoMovieArchetypeShot.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeShot.Affordance,
  AutoMovieArchetypeShot.Dimension
> {
  return declareShot(
    withReference<AutoMovieArchetypeShot.Dimension>(
      {
        family: "shot",
        units: SHOT_UNITS,
        seed,
        fixed: params,
        choices: {
          kind: {
            value: params.kind,
            options: {
              men: {
                bands: SHOT_BANDS.men,
                limits: {
                  mass: ruleLimit(
                    "kg",
                    7.26,
                    null,
                    `${SHOT_RULE_SOURCE}: the men's at least 7.26 kg for admission`,
                  ),
                },
              },
              women: {
                bands: SHOT_BANDS.women,
                limits: {
                  mass: ruleLimit(
                    "kg",
                    4,
                    null,
                    `${SHOT_RULE_SOURCE}: the women's at least 4 kg for admission`,
                  ),
                },
              },
            },
          },
        },
      },
      SHOT_REFERENCE[params.kind],
    ),
    params,
  );
}
