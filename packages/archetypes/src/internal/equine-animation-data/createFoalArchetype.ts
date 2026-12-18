import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelLaw } from "@automovie/interface";

import type { AutoMovieArchetypeEquine } from "../../models/animals/equine/AutoMovieArchetypeEquine";
import { AutoMovieArchetypeFoal } from "../../models/animals/equine/AutoMovieArchetypeFoal";
import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { createEquidArchetype } from "../equine-equipment/createEquidArchetype";
import { HORSE_PROFILE } from "../quadruped-anatomy/HORSE_PROFILE";
import { refuseArchetypeOperation } from "../seeded-parameters/refuseArchetypeOperation";
import { growthFoalArchetype } from "./growthFoalArchetype";
import { profileFoalArchetype } from "./profileFoalArchetype";

/** The foal's withers height: the mature height times the growth fraction. */
const HEIGHT: IAutoMovieModelLaw<"mature" | "withers"> = {
  terms: [{ factor: 1, powers: { mature: 1, withers: 1 } }],
};

/** A foal of an age under its mature height, untacked unless tack is given. */
export function createFoalArchetype(
  {
    age = 0,
    mature = AutoMovieArchetypeFoal.MATURE,
    tack = "bare",
    id,
  }: AutoMovieArchetypeFoal.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeEquine.Affordance,
  AutoMovieArchetypeEquine.Dimension
> {
  if (
    !AutoMovieCoreModelCompiler.fits(age, {
      minimum: 0,
      maximum: AutoMovieArchetypeFoal.WEANING,
    })
  )
    return refuseArchetypeOperation({
      kind: "parameter",
      archetype: "foal",
      axis: "age",
      value: age,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: AutoMovieArchetypeFoal.WEANING,
        unit: "",
      },
      reason: `a foal's age is from birth to weaning, 0 to ${AutoMovieArchetypeFoal.WEANING} days`,
      fix: "state the age in days between birth and weaning",
    });
  const growth: AutoMovieArchetypeFoal.IGrowth = growthFoalArchetype(age);
  return createEquidArchetype(
    {
      archetype: HORSE_PROFILE.archetype,
      axis: "breed",
      profiles: {
        foal: profileFoalArchetype(
          AutoMovieCoreModelCompiler.derive(HEIGHT, {
            mature,
            withers: growth.withers,
          }),
          growth,
        ),
      },
    },
    { tack, id },
    seed,
  );
}
