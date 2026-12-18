import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeStageWeaponProp } from "../../models/props/equipment/AutoMovieArchetypeStageWeaponProp";
import { STAGE_SHAFT_DISPLAY_HEIGHTS } from "./STAGE_SHAFT_DISPLAY_HEIGHTS";
import { STAGE_SHAFT_HEIGHT } from "./STAGE_SHAFT_HEIGHT";
import { STAGE_SHAFT_UNITS } from "./STAGE_SHAFT_UNITS";
import { declareStageWeaponProp } from "./declareStageWeaponProp";

/** Draw and compile one padded form, at its outline's own height by default. */
export function createStageWeaponPropArchetype(
  params: AutoMovieArchetypeStageWeaponProp.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeStageWeaponProp.Affordance,
  AutoMovieArchetypeStageWeaponProp.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeStageWeaponProp.Dimension,
    { kind: AutoMovieArchetypeStageWeaponProp.Kind }
  >({
    family: "stageWeaponProp",
    units: STAGE_SHAFT_UNITS,
    seed,
    fixed: { height: params.height ?? STAGE_SHAFT_DISPLAY_HEIGHTS[params.kind] },
    bands: { height: STAGE_SHAFT_HEIGHT },
    choices: {
      kind: {
        value: params.kind,
        options: {
          mace: {},
          pike: {},
          shuo: {},
          halberd: {},
          longBlade: {},
          crescentBlade: {},
          sideBlade: {},
          serpentBlade: {},
          offsetHammer: {},
          linked: {},
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareStageWeaponProp(dimensions.value, params.id),
  );
}
