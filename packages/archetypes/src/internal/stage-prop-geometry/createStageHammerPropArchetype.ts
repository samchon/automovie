import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeStageHammerProp } from "../../props/tool/AutoMovieArchetypeStageHammerProp";
import { createStageWeaponPropArchetype } from "./createStageWeaponPropArchetype";

/** The offset hammer among the padded stage forms. */
export function createStageHammerPropArchetype(
  params: AutoMovieArchetypeStageHammerProp.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeStageHammerProp.Affordance,
  AutoMovieArchetypeStageHammerProp.Dimension
> {
  return createStageWeaponPropArchetype(
    { ...params, kind: "offsetHammer" },
    seed,
  );
}
