import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStageBladeProp } from "../../models/props/equipment/AutoMovieArchetypeStageBladeProp";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { STAGE_BLADE_LAWS } from "./STAGE_BLADE_LAWS";
import { STAGE_BLADE_PROFILES } from "./STAGE_BLADE_PROFILES";
import { STAGE_BLADE_UNITS } from "./STAGE_BLADE_UNITS";
import { declareStageBladeProp } from "./declareStageBladeProp";
import { stageBladeDraw } from "./stageBladeDraw";

type Dimension = AutoMovieArchetypeStageBladeProp.Dimension;

const keysOf = (row: object): Dimension[] => Object.keys(row) as Dimension[];

/** Declare a padded blade of its kind's outline, or of its author's own sizes. */
export function createStageBladePropArchetype(
  params: AutoMovieArchetypeStageBladeProp.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageBladeProp.Affordance,
  Dimension
> {
  const { kind } = params;
  const { colors: _colors, ...fixed } = params;
  const profile: AutoMovieArchetypeStageBladeProp.IForm = {
    ...STAGE_BLADE_PROFILES[kind],
    ...params.form,
  };
  const draw = stageBladeDraw(kind, profile);
  return declareStageBladeProp(
    {
      ...draw,
      seed,
      fixed,
      limits: { ...draw.limits, mass: authoredLimit<Dimension>("kg", "Weigh the complete padded prop.") },
      choices: {
        kind: {
          value: kind,
          options: Object.fromEntries(
            Object.keys(STAGE_BLADE_LAWS).map((name) => [name, {}]),
          ),
        },
        parts: foreignSizes<Dimension>(STAGE_BLADE_UNITS, [
          "length",
          "mass",
          ...keysOf(draw.laws),
        ]),
      },
    },
    params,
    profile,
  );
}
