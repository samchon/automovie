import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStageWeaponProp } from "../../models/props/equipment/AutoMovieArchetypeStageWeaponProp";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { STAGE_AXE } from "./STAGE_AXE";
import { STAGE_SHAFT_LAWS } from "./STAGE_SHAFT_LAWS";
import { STAGE_SHAFT_UNITS } from "./STAGE_SHAFT_UNITS";
import { STAGE_WEAPON_FORMS } from "./STAGE_WEAPON_FORMS";
import { declareStageWeaponProp } from "./declareStageWeaponProp";
import { stageShaftDraw } from "./stageShaftDraw";

type Dimension = AutoMovieArchetypeStageWeaponProp.Dimension;

const keysOf = (row: object): Dimension[] => Object.keys(row) as Dimension[];

/** Declare a padded long prop of its kind's outline, or of its author's sizes. */
export function createStageWeaponPropArchetype(
  params: AutoMovieArchetypeStageWeaponProp.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageWeaponProp.Affordance,
  Dimension
> {
  const { kind } = params;
  const { colors: _colors, axe: outline, ...fixed } = params;
  const axe = { ...STAGE_AXE, ...outline };
  const form: AutoMovieArchetypeStageWeaponProp.IForm = {
    ...STAGE_WEAPON_FORMS[kind],
    ...params.form,
  };
  const draw = stageShaftDraw(kind, form, axe.root);
  return declareStageWeaponProp(
    {
      ...draw,
      seed,
      fixed,
      limits: { ...draw.limits, mass: authoredLimit<Dimension>("kg", "Weigh the complete padded prop.") },
      choices: {
        kind: {
          value: kind,
          options: Object.fromEntries(
            Object.keys(STAGE_SHAFT_LAWS).map((name) => [name, {}]),
          ),
        },
        parts: foreignSizes<Dimension>(STAGE_SHAFT_UNITS, [
          "height",
          "mass",
          ...keysOf(draw.laws),
        ]),
      },
    },
    params,
    form,
    axe,
  );
}
