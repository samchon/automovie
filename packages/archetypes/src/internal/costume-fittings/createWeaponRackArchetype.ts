import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeWeaponRack } from "../../models/weapons/AutoMovieArchetypeWeaponRack";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { WEAPON_RACK_MODELS } from "./WEAPON_RACK_MODELS";
import { WEAPON_RACK_UNITS } from "./WEAPON_RACK_UNITS";
import { declareWeaponRack } from "./declareWeaponRack";

type Dimension = AutoMovieArchetypeWeaponRack.Dimension;

const POSITIVE_MASS: IAutoMovieModelLimit<Dimension> = {
  required: true,
  minimum: 0,
  maximum: null,
  open: "minimum",
  unit: "kg",
  source: "Measured weapon rack mass in kilograms.",
};

const BASE_HEIGHT: IAutoMovieModelLimit<Dimension> = {
  required: true,
  minimum: 0,
  maximum: "height",
  open: "both",
  unit: "m",
  source: "Measured weapon rack base height shorter than overall rack height.",
};

const POST_SECTION: IAutoMovieModelLimit<Dimension> = {
  required: true,
  minimum: 0,
  maximum: "depth",
  open: "minimum",
  unit: "m",
  source: "Measured post diameter and top-rail section in metres.",
};

/** Declare a catalogued weapon rack or one of the author's sizes. */
export function createWeaponRackArchetype(
  params: AutoMovieArchetypeWeaponRack.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWeaponRack.Affordance,
  AutoMovieArchetypeWeaponRack.Dimension
> {
  const { width, depth, height, base, post, mass } = params;
  const draw: IAutoMovieModelDraw<Dimension> = {
    family: "weaponRack",
    units: WEAPON_RACK_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed: { width, depth, height, base, post, mass },
    limits: {
      post: POST_SECTION,
      mass: POSITIVE_MASS,
    },
    choices: {
      sizes: specimenChoice(
        params.sizes,
        {},
        WEAPON_RACK_UNITS,
        { base: BASE_HEIGHT },
        {
          choices: {
            model: {
              value: params.model,
              options: {
                medievalExtreme: { figures: WEAPON_RACK_MODELS.medievalExtreme },
                gladney: {
                  figures: WEAPON_RACK_MODELS.gladney,
                  limits: { base: BASE_HEIGHT },
                },
              },
            },
          },
          fixes: ["width", "depth", "height", "base"],
        },
      ),
    },
  };
  return declareWeaponRack(draw, params);
}
