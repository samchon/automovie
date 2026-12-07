import { AutoMovieArchetypeEquine } from "../../animals/AutoMovieArchetypeEquine";
import { AutoMovieArchetypeFoal } from "../../animals/AutoMovieArchetypeFoal";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { equidEquineArchetype } from "../equine-equipment/equidEquineArchetype";
import { HORSE_PROFILE } from "../quadruped-anatomy/HORSE_PROFILE";
import { growthFoalArchetype } from "./growthFoalArchetype";
import { profileFoalArchetype } from "./profileFoalArchetype";

/**
 * A foal from birth to weaning: the horse's body at a fraction of a mature
 * horse's height, its distal limbs relatively longer, its trunk relatively
 * shorter.
 */
export function createFoalArchetype(
  params: AutoMovieArchetypeFoal.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeEquine.Affordance,
  AutoMovieArchetypeEquine.Dimension
> {
  const age: number = params.age ?? 0;
  if (age < 0 || age > AutoMovieArchetypeFoal.WEANING)
    throw new AutoMovieArchetypeRefusal({
      kind: "parameter",
      archetype: AutoMovieArchetypeFoal.ARCHETYPE,
      axis: "age",
      value: age,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: AutoMovieArchetypeFoal.WEANING,
        unit: "days",
      },
      reason: `a foal's age is measured from birth to weaning at ${AutoMovieArchetypeFoal.WEANING} days`,
      fix: "Give an age in days from 0 to weaning.",
    });
  const mature: number = params.mature ?? AutoMovieArchetypeFoal.MATURE;
  const growth: AutoMovieArchetypeFoal.IGrowth =
    growthFoalArchetype(age);
  const withers: number = mature * growth.withers;
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeEquine.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeEquine.Dimension>(
      HORSE_PROFILE.archetype,
      AutoMovieArchetypeEquine.UNITS,
      seed,
      {},
    );
  draw.derive("withersHeight", withers);
  return equidEquineArchetype(
    profileFoalArchetype(withers, growth),
    { tack: params.tack ?? "bare", id: params.id },
    draw,
  );
}
