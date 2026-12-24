import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeWeaponLoop } from "../../models/weapons/AutoMovieArchetypeWeaponLoop";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { WEAPON_LOOP_FORMS } from "./WEAPON_LOOP_FORMS";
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

const MIDDLE_STRAP_LENGTH: IAutoMovieModelLimit<Dimension> = {
  required: true,
  minimum: 0,
  maximum: "length",
  open: "minimum",
  unit: "m",
  source: "A strap along the middle of the opening ends within its length.",
};

/** Declare a belt loop or a back sleeve for a baton, a bat or a blade. */
export function createWeaponLoopArchetype(
  params: AutoMovieArchetypeWeaponLoop.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWeaponLoop.Affordance,
  AutoMovieArchetypeWeaponLoop.Dimension
> {
  const rings = WEAPON_LOOP_MODELS.belt!;
  const { aperture, length, wall, strap, strapWidth, mass, passes } = params;
  const strapAt = params.strapAt ?? WEAPON_LOOP_FORMS[params.kind].strapAt;
  const draw: IAutoMovieModelDraw<Dimension> = {
    family: "weaponLoop",
    units: WEAPON_LOOP_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed: { aperture, length, wall, strap, strapWidth, mass, passes },
    constraints:
      passes === undefined
        ? []
        : [
            {
              terms: { aperture: 1, passes: -1 },
              minimum: 0,
              reason: "What the loop carries passes through its opening.",
            },
          ],
    limits: {
      length: POSITIVE_LENGTH,
      wall: POSITIVE_LENGTH,
      strap: strapAt === "above" ? POSITIVE_LENGTH : MIDDLE_STRAP_LENGTH,
      strapWidth: POSITIVE_LENGTH,
      mass: POSITIVE_MASS,
      ...(passes === undefined ? {} : { passes: POSITIVE_LENGTH }),
    },
    choices: {
      kind: {
        value: params.kind,
        options: {
          belt: {

            choices: {
              sizes: specimenChoice(
                params.sizes,
                {},
                WEAPON_LOOP_UNITS,
                undefined,
                {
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
                  fixes: ["aperture"],
                },
              ),
            },
          },
          back: { limits: { aperture: POSITIVE_LENGTH } },
        },
      },
    },
  };
  return declareWeaponLoop(draw, params);
}
