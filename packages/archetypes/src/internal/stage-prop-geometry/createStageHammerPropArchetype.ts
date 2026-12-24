import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStageHammerProp } from "../../models/props/tool/AutoMovieArchetypeStageHammerProp";
import { createStageWeaponPropArchetype } from "./createStageWeaponPropArchetype";

/** The offset hammer among the padded stage forms. */
export function createStageHammerPropArchetype(
  params: AutoMovieArchetypeStageHammerProp.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageHammerProp.Affordance,
  AutoMovieArchetypeStageHammerProp.Dimension
> {
  return createStageWeaponPropArchetype(
    { ...params, kind: "offsetHammer" },
    seed,
  );
}
