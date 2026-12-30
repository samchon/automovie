import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeWeaponRack } from "../../models/weapons/AutoMovieArchetypeWeaponRack";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { countLimit } from "../authored-measures/countLimit";
import { figureOptions } from "../authored-measures/figureOptions";
import { larger } from "../authored-measures/larger";
import { scaled } from "../authored-measures/scaled";
import { limitWithin } from "../authored-measures/limitWithin";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { WEAPON_RACK_BUILD } from "./WEAPON_RACK_BUILD";
import { WEAPON_RACK_MODELS } from "./WEAPON_RACK_MODELS";
import { WEAPON_RACK_UNITS } from "./WEAPON_RACK_UNITS";
import { declareWeaponRack } from "./declareWeaponRack";

type Dimension = AutoMovieArchetypeWeaponRack.Dimension;

const POSITIVE_MASS: IAutoMovieModelLimit<Dimension> = authoredLimit(
  "kg",
  "Measured weapon rack mass in kilograms.",
);

const BASE_HEIGHT: IAutoMovieModelLimit<Dimension> = limitWithin(
  "m",
  "height",
  "Measured weapon rack base height shorter than overall rack height.",
);

const POST_SECTION: IAutoMovieModelLimit<Dimension> = {
  ...authoredLimit<Dimension>(
    "m",
    "Measured post diameter and top-rail section in metres.",
  ),
  maximum: "depth",
};

/** Declare a catalogued weapon rack or one of the author's sizes. */
export function createWeaponRackArchetype(
  params: AutoMovieArchetypeWeaponRack.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWeaponRack.Affordance,
  AutoMovieArchetypeWeaponRack.Dimension
> {
  const build = { ...WEAPON_RACK_BUILD, ...params.build };
  const { seat, notch } = build;
  const { width, depth, height, base, post, mass, slots = build.slots } = params;
  const draw: IAutoMovieModelDraw<Dimension> = {
    family: "weaponRack",
    units: WEAPON_RACK_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed: { width, depth, height, base, post, mass, slots },
    limits: {
      post: POST_SECTION,
      mass: POSITIVE_MASS,
      slots: countLimit(1, "Each weapon has its slot.", MOST_COPIES),
    },
    constraints: [
      {
        requires: [{ name: "slots", value: slots, least: 1, reason: "Each weapon has its slot." }],
        terms: { width: 1, post: -2 },
        minimum: scaled<never>(slots, larger<never>(seat.width, notch.width)),
        reason: "The slots stand side by side between the posts.",
      },
    ],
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
              options: figureOptions<Dimension>(WEAPON_RACK_MODELS, {
                gladney: { limits: { base: BASE_HEIGHT } },
              }),
            },
          },
          fixes: ["width", "depth", "height", "base"],
        },
      ),
    },
  };
  return declareWeaponRack(draw, params, slots);
}
