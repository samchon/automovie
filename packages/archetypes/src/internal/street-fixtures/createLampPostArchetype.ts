import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeLampPost } from "../../models/architecture/structure/AutoMovieArchetypeLampPost";
import { pickSizes } from "../authored-measures/pickSizes";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { STREET_FIXTURE_BANDS } from "./STREET_FIXTURE_BANDS";
import { STREET_FIXTURE_UNITS } from "./STREET_FIXTURE_UNITS";
import type { StreetFixtureDimension } from "./StreetFixtureDimension";
import { declareLampPost } from "./declareLampPost";

/** Declare a lamp post. */
export function createLampPostArchetype(
  params: AutoMovieArchetypeLampPost.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeLampPost.Affordance, Dimension> {
  return declareLampPost(
    {
      family: "streetFixture",
      units: STREET_FIXTURE_UNITS,
      seed,
      fixed: pickSizes<Dimension, number>(params, Object.keys(STREET_FIXTURE_UNITS) as Dimension[]),
      bands: STREET_FIXTURE_BANDS.lampPost,
      limits: { mass: authoredLimit("kg", "The fixture has a mass.") },
      constraints: [
        {
          terms: { height: 1, baseHeight: -1 },
          minimum: 0,
          open: "minimum",
          reason: "The shaft rises out of its base.",
        },
      ],
      choices: {
        parts: foreignSizes(STREET_FIXTURE_UNITS, [
          "height",
          "diameter",
          "top",
          "base",
          "baseHeight",
          "head",
          "headHeight",
          "mass",
        ]),
      },
    },
    params,
  );
}
type Dimension = StreetFixtureDimension;
