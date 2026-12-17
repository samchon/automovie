import type { AutoMovieArchetypeEquine } from "../../animals/equine/AutoMovieArchetypeEquine";
import { AutoMovieArchetypeFoal } from "../../animals/equine/AutoMovieArchetypeFoal";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { createEquidArchetype } from "../equine-equipment/createEquidArchetype";
import { HORSE_PROFILE } from "../quadruped-anatomy/HORSE_PROFILE";
import { growthFoalArchetype } from "./growthFoalArchetype";
import { profileFoalArchetype } from "./profileFoalArchetype";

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
  const growth: AutoMovieArchetypeFoal.IGrowth = growthFoalArchetype(age);
  return createEquidArchetype(
    {
      archetype: HORSE_PROFILE.archetype,
      axis: "breed",
      profiles: { foal: profileFoalArchetype(mature * growth.withers, growth) },
    },
    { tack, id },
    seed,
  );
}
