import { AutoMovieArchetypeFoal } from "../../animals/equine/AutoMovieArchetypeFoal";
import { FOAL_GROWTH_DISTAL } from "./FOAL_GROWTH_DISTAL";
import { FOAL_GROWTH_HEIGHT } from "./FOAL_GROWTH_HEIGHT";
import { FOAL_GROWTH_TRUNK } from "./FOAL_GROWTH_TRUNK";

/** The growth fractions at an age, linear between birth and weaning. */
export function growthFoalArchetype(
  age: number,
): AutoMovieArchetypeFoal.IGrowth {
  const u: number = age / AutoMovieArchetypeFoal.WEANING;
  const withers: number =
    FOAL_GROWTH_HEIGHT.birth +
    (FOAL_GROWTH_HEIGHT.weaning - FOAL_GROWTH_HEIGHT.birth) * u;
  return {
    withers,
    distal:
      FOAL_GROWTH_DISTAL.birth +
      (FOAL_GROWTH_DISTAL.weaning - FOAL_GROWTH_DISTAL.birth) * u,
    trunk: FOAL_GROWTH_TRUNK * withers,
  };
}
