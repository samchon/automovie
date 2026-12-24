import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDrinkware } from "../../models/props/container/AutoMovieArchetypeDrinkware";
import { DRINKWARE_FULL_LEVELS } from "./DRINKWARE_FULL_LEVELS";
import { DRINKWARE_REFERENCE } from "./DRINKWARE_REFERENCE";
import { declareDrinkware } from "./declareDrinkware";
import { drawDrinkware } from "./drawDrinkware";

/** A drinking vessel of one of seven kinds, empty or with a drink in it. */
export function createDrinkwareArchetype(
  params: AutoMovieArchetypeDrinkware.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeDrinkware.Affordance,
  AutoMovieArchetypeDrinkware.Dimension
> {
  const { kind, fill = 0 } = params;
  const reference: Readonly<
    Partial<Record<AutoMovieArchetypeDrinkware.Dimension, number>>
  > = DRINKWARE_REFERENCE[kind];
  // A cup is widest at its rim; mug and glass have no widest place between.
  const belly: number = params.belly ?? reference.belly ?? 1;
  const level: number | null =
    fill === 0 ? null : (params.level ?? fill * DRINKWARE_FULL_LEVELS[kind]);
  return declareDrinkware(
    params,
    drawDrinkware(params, level, seed),
    belly,
    level,
  );
}
