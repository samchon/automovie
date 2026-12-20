import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeWeaponLoop } from "../../models/weapons/AutoMovieArchetypeWeaponLoop";
import { WEAPON_LOOP_MODELS } from "./WEAPON_LOOP_MODELS";
import { WEAPON_LOOP_UNITS } from "./WEAPON_LOOP_UNITS";
import { declareWeaponLoop } from "./declareWeaponLoop";

type Dimension = AutoMovieArchetypeWeaponLoop.Dimension;

const POSITIVE_LENGTH: IAutoMovieModelLimit<Dimension> = {
  required: true,
  minimum: 0,
  maximum: null,
  open: "minimum",
  unit: "m",
  source: "Measured weapon loop dimension in metres.",
};

const POSITIVE_MASS: IAutoMovieModelLimit<Dimension> = {
  required: true,
  minimum: 0,
  maximum: null,
  open: "minimum",
  unit: "kg",
  source: "Measured weapon loop mass in kilograms.",
};

const BAT_SLEEVE_APERTURE: IAutoMovieModelLimit<Dimension> = {
  required: true,
  minimum: 2.61 * AutoMovieArchetypeUnits.INCH,
  maximum: null,
  open: "minimum",
  unit: "m",
  source:
    "Official Baseball Rules 2024, 3.02(a): bat barrel at most 2.61 in across.",
};

const BACK_STRAP_LENGTH: IAutoMovieModelLimit<Dimension> = {
  required: true,
  minimum: 0,
  maximum: "length",
  open: "minimum",
  unit: "m",
  source: "Authored back sleeve strap length inside the sleeve's own length.",
};

/** Declare a belt loop for a baton or a back sleeve for a bat. */
export function createWeaponLoopArchetype(
  params: AutoMovieArchetypeWeaponLoop.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWeaponLoop.Affordance,
  AutoMovieArchetypeWeaponLoop.Dimension
> {
  const rings = WEAPON_LOOP_MODELS.belt!;
  const { aperture, length, wall, strap, strapWidth, mass } = params;
  const draw: IAutoMovieModelDraw<Dimension> = {
    family: "weaponLoop",
    units: WEAPON_LOOP_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed: { aperture, length, wall, strap, strapWidth, mass },
    limits: {
      length: POSITIVE_LENGTH,
      wall: POSITIVE_LENGTH,
      strapWidth: POSITIVE_LENGTH,
      mass: POSITIVE_MASS,
    },
    choices: {
      kind: {
        value: params.kind,
        options: {
          belt: {
            limits: { strap: POSITIVE_LENGTH },
            choices: {
              model: {
                value: params.model,
                options: {
                  safariland692s: { figures: rings.safariland692s },
                  rothco: { figures: rings.rothco },
                  highSpeedGear: { figures: rings.highSpeedGear },
                },
              },
            },
          },
          back: {
            limits: {
              aperture: BAT_SLEEVE_APERTURE,
              strap: BACK_STRAP_LENGTH,
            },
          },
        },
      },
    },
  };
  return declareWeaponLoop(draw, params);
}
