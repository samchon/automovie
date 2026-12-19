import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeCat } from "../../models/animals/domestic/AutoMovieArchetypeCat";
import type { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { CREATE_COHORT_QUADRUPED_TEMPO } from "../quadruped-placement/CREATE_COHORT_QUADRUPED_TEMPO";
import { refusedArchetypeConstruction } from "../seeded-parameters/refusedArchetypeConstruction";
import { CAT_BODY_REFERENCE } from "./CAT_BODY_REFERENCE";
import { QUADRUPED_UNITS } from "./QUADRUPED_UNITS";
import { admitQuadrupedInputs } from "./admitQuadrupedInputs";
import { buildCatBody } from "./buildCatBody";
import { declareQuadrupedAnimal } from "./declareQuadrupedAnimal";

/** Draw and compile one bare adult domestic cat. */
export function createCatArchetype(
  params: AutoMovieArchetypeCat.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeQuadrupedBody.Bone,
  AutoMovieArchetypeQuadrupedBody.Dimension
> {
  const { withers, girth, mass } = CAT_BODY_REFERENCE;
  const errors = admitQuadrupedInputs("cat", {
    mass: params.mass,
    tempo: params.tempo,
  });
  if (errors.length > 0) return refusedArchetypeConstruction(errors);
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "cat",
    units: QUADRUPED_UNITS,
    seed,
    fixed: { tempo: params.tempo },
    choices: {
      cohort: {
        options: {
          adult: {
            figures: {
              withersHeight: withers,
              girth,
              ...(params.mass === undefined ? { mass } : {}),
            },
            bands: { tempo: CREATE_COHORT_QUADRUPED_TEMPO },
          },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareQuadrupedAnimal({
      id: params.id,
      name: "adult domestic cat prototype",
      dimensions: dimensions.value,
      mass: params.mass,
      body: buildCatBody(),
      foot: "paw",
      fragments: [],
    }),
  );
}
