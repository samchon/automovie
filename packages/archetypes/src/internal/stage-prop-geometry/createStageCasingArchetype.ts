import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStageCasing } from "../../models/weapons/AutoMovieArchetypeStageCasing";
import { STAGE_CASING } from "./STAGE_CASING";
import { declareStageCasing } from "./declareStageCasing";

/** Declare the one catalogued rifle casing. */
export function createStageCasingArchetype(
  params: AutoMovieArchetypeStageCasing.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageCasing.Affordance,
  AutoMovieArchetypeStageCasing.Dimension
> {
  return declareStageCasing(params.location, params.id, {
    family: "stageCasing",
    units: { length: "m", diameter: "m", mass: "kg" },
    choices: {
      model: {
        value: "springfield",
        options: {
          springfield: {
            figures: {
              length: STAGE_CASING.length,
              diameter: STAGE_CASING.rim,
              mass: STAGE_CASING.mass,
            },
          },
        },
      },
    },
  });
}
