import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBollard } from "../../models/architecture/structure/AutoMovieArchetypeBollard";
import { pickSizes } from "../authored-measures/pickSizes";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { STREET_FIXTURE_BANDS } from "./STREET_FIXTURE_BANDS";
import { STREET_FIXTURE_MODELS } from "./STREET_FIXTURE_MODELS";
import { STREET_FIXTURE_UNITS } from "./STREET_FIXTURE_UNITS";
import type { StreetFixtureDimension } from "./StreetFixtureDimension";
import { declareBollard } from "./declareBollard";

/** Declare a steel pipe bollard. */
export function createBollardArchetype(
  params: AutoMovieArchetypeBollard.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeBollard.Affordance, Dimension> {
  return declareBollard(
    {
      family: "streetFixture",
      units: STREET_FIXTURE_UNITS,
      seed,
      fixed: pickSizes<Dimension, number>(params, Object.keys(STREET_FIXTURE_UNITS) as Dimension[]),
      bands: STREET_FIXTURE_BANDS.bollard,
      choices: {
        parts: foreignSizes(STREET_FIXTURE_UNITS, ["height", ...READ]),
        source: specimenChoice<Dimension>(
          params.source,
          {},
          STREET_FIXTURE_UNITS,
          undefined,
          {
            fixes: READ,
            choices: {
              model: {
                value: params.model,
                options: STREET_FIXTURE_MODELS.bollard,
              },
            },
          },
        ),
      },
    },
    params,
  );
}
type Dimension = StreetFixtureDimension;

/** What a read bollard fixes and a measured one states. */
const READ: readonly Dimension[] = ["diameter", "mass"];
