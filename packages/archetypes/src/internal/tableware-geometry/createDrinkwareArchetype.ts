import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDrinkware } from "../../models/props/container/AutoMovieArchetypeDrinkware";
import { DRINKWARE_FORMS } from "./DRINKWARE_FORMS";
import { DRINKWARE_REFERENCE } from "./DRINKWARE_REFERENCE";
import { declareDrinkware } from "./declareDrinkware";
import { drawDrinkware } from "./drawDrinkware";

/** A drinking vessel by its name or its parts, empty or with a drink in it. */
export function createDrinkwareArchetype(
  params: AutoMovieArchetypeDrinkware.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeDrinkware.Affordance,
  AutoMovieArchetypeDrinkware.Dimension
> {
  const { fill = 0 } = params;
  const { detail: _detail, ...measures } = params;
  const form = params.form ?? DRINKWARE_FORMS[params.kind];
  const reference: Readonly<
    Partial<Record<AutoMovieArchetypeDrinkware.Dimension, number>>
  > = params.form === undefined ? DRINKWARE_REFERENCE[params.kind] : {};
  // An outline that states none has no widest place between floor and rim.
  const belly: number = params.belly ?? reference.belly ?? 1;
  const level: number | null =
    fill === 0 ? null : (params.level ?? fill * form.full);
  return declareDrinkware(
    params,
    form,
    drawDrinkware(measures, form, reference, level, seed),
    belly,
    level,
  );
}
