import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelLaw } from "@automovie/interface";

import { AutoMovieArchetypeFoal } from "../../models/animals/equine/AutoMovieArchetypeFoal";
import { FOAL_GROWTH_DISTAL } from "./FOAL_GROWTH_DISTAL";
import { FOAL_GROWTH_HEIGHT } from "./FOAL_GROWTH_HEIGHT";
import { FOAL_GROWTH_TRUNK } from "./FOAL_GROWTH_TRUNK";
import type { IFoalGrowthEnds } from "./IFoalGrowthEnds";

/**
 * A fraction that runs straight from its birth value to its weaning value, times
 * a share of it.
 */
const LINE: IAutoMovieModelLaw<
  "age" | "birth" | "weaning" | "share" | "span"
> = {
  terms: [
    { factor: 1, powers: { share: 1, birth: 1 } },
    { factor: 1, powers: { share: 1, weaning: 1, age: 1, span: -1 } },
    { factor: -1, powers: { share: 1, birth: 1, age: 1, span: -1 } },
  ],
};

/** The growth fractions at an age, linear between birth and weaning. */
export function growthFoalArchetype(
  age: number,
): AutoMovieArchetypeFoal.IGrowth {
  const line = (
    ends: Readonly<IFoalGrowthEnds>,
    share: number = 1,
  ): number =>
    AutoMovieCoreModelCompiler.derive(LINE, {
      age,
      share,
      birth: ends.birth,
      weaning: ends.weaning,
      span: AutoMovieArchetypeFoal.WEANING,
    });
  return {
    withers: line(FOAL_GROWTH_HEIGHT),
    distal: line(FOAL_GROWTH_DISTAL),
    trunk: line(FOAL_GROWTH_HEIGHT, FOAL_GROWTH_TRUNK),
  };
}
