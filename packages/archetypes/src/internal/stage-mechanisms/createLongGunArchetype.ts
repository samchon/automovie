import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";
import { LONG_GUN_BANDS } from "../firearm-geometry/LONG_GUN_BANDS";
import { LONG_GUN_MODELS } from "../firearm-geometry/LONG_GUN_MODELS";
import { declareBoltAction } from "../firearm-geometry/declareBoltAction";
import { declareLeverAction } from "../firearm-geometry/declareLeverAction";
import { declareLongGun } from "../firearm-geometry/declareLongGun";
import { declareMusketAction } from "../firearm-geometry/declareMusketAction";
import { declareSlidingAction } from "../firearm-geometry/declareSlidingAction";
import { LONG_GUN_LOCK_ESTIMATES } from "./LONG_GUN_LOCK_ESTIMATES";
import { LONG_GUN_LOCK_PIPES } from "./LONG_GUN_LOCK_PIPES";
import { LONG_GUN_UNITS } from "./LONG_GUN_UNITS";

type Dimension = AutoMovieArchetypeLongGun.Dimension;
type Quantity =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;

const positiveLimit = (
  unit: "m" | "kg",
  source: string,
): IAutoMovieModelLimit<Dimension> => ({
  minimum: 0,
  maximum: null,
  open: "minimum",
  required: true,
  unit,
  source,
});

/**
 * Declare a carbine, a pump shotgun, a musket, a bolt-action rifle or a lever
 * action. A carbine, a musket and a rifle are one of their read models whole.
 *
 * The supporting hand takes a musket "at the swell" (The Manual Exercise, as
 * Ordered by His Majesty in 1764,
 * https://battlefields.org/learn/primary-sources/manual-exercise-ordered-his-majesty-1764),
 * the stock's bulge where the ramrod enters it, taken at the rearmost pipe; any
 * other gun under the middle of its barrel.
 */
export function createLongGunArchetype(
  params: AutoMovieArchetypeLongGun.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeLongGun.Affordance, Dimension> {
  const carbine = LONG_GUN_MODELS.carbine!;
  const rifle = LONG_GUN_MODELS.rifle!;
  const fixed: Partial<Record<Dimension, number>> = {};
  if (params.length !== undefined) fixed.length = params.length;
  if (params.barrel !== undefined) fixed.barrel = params.barrel;
  if (params.lengthOfPull !== undefined)
    fixed.lengthOfPull = params.lengthOfPull;
  if (params.travel !== undefined) fixed.travel = params.travel;
  if (params.sightHeight !== undefined) fixed.sightHeight = params.sightHeight;
  if (params.ball !== undefined) fixed.ball = params.ball;
  if (params.mass !== undefined) fixed.mass = params.mass;

  const draw: IAutoMovieModelDraw<Dimension> = {
    family: "longGun",
    units: LONG_GUN_UNITS,
    seed,
    fixed,
    choices: {
      kind: {
        value: params.kind,
        options: {
          carbine: {
            bands: LONG_GUN_BANDS.carbine,
            limits: {
              lengthOfPull: positiveLimit(
                "m",
                "Author-supplied carbine length of pull",
              ),
              sightHeight: positiveLimit(
                "m",
                "Author-supplied carbine sight height",
              ),
            },
            choices: {
              model: {
                value:
                  params.model ?? (seed === undefined ? "r0977hb" : undefined),
                options: {
                  r0977hb: { figures: carbine.r0977hb },
                  r0979: { figures: carbine.r0979 },
                  cr6921: { figures: carbine.cr6921 },
                },
              },
            },
          },
          shotgun: {
            bands: LONG_GUN_BANDS.shotgun,
            limits: {
              travel: positiveLimit("m", "Author-supplied shotgun pump stroke"),
              sightHeight: positiveLimit(
                "m",
                "Author-supplied shotgun sight height",
              ),
              mass: positiveLimit("kg", "Author-supplied shotgun mass"),
            },
          },
          musket: {
            limits: {
              lengthOfPull: positiveLimit(
                "m",
                "Author-supplied musket length of pull",
              ),
              sightHeight: positiveLimit(
                "m",
                "Author-supplied musket sight height",
              ),
              mass: positiveLimit("kg", "Author-supplied musket mass"),
              ball: positiveLimit("m", "Author-supplied musket ball diameter"),
            },
            choices: {
              model: {
                value:
                  params.model ?? (seed === undefined ? "shortLand" : undefined),
                options: {
                  shortLand: { figures: LONG_GUN_MODELS.musket!.shortLand },
                },
              },
            },
          },
          rifle: {
            choices: {
              model: {
                value:
                  params.model ?? (seed === undefined ? "m1903" : undefined),
                options: {
                  m1903: {
                    figures: rifle.m1903,
                    limits: {
                      barrel: positiveLimit(
                        "m",
                        "Author-supplied M1903 barrel length",
                      ),
                      lengthOfPull: positiveLimit(
                        "m",
                        "Author-supplied M1903 length of pull",
                      ),
                      sightHeight: positiveLimit(
                        "m",
                        "Author-supplied M1903 sight height",
                      ),
                    },
                  },
                  kar98k: {
                    figures: rifle.kar98k,
                    limits: {
                      lengthOfPull: positiveLimit(
                        "m",
                        "Author-supplied Kar 98k length of pull",
                      ),
                      sightHeight: positiveLimit(
                        "m",
                        "Author-supplied Kar 98k sight height",
                      ),
                    },
                  },
                },
              },
            },
          },
          leverAction: {
            bands: LONG_GUN_BANDS.leverAction,
            limits: {
              sightHeight: positiveLimit(
                "m",
                "Author-supplied lever-action sight height",
              ),
            },
          },
        },
      },
    },
  };

  const { kind } = params;
  const barrel: Quantity = { dimension: "barrel" };
  const length: Quantity = { dimension: "length" };
  const front: number = LONG_GUN_LOCK_ESTIMATES.rod.pipe;
  const step: Quantity = {
    operator: "/",
    left: { operator: "-", left: barrel, right: front },
    right: LONG_GUN_LOCK_PIPES,
  };
  const hold: Quantity =
    kind === "musket"
      ? {
          operator: "+",
          left: { operator: "-", left: length, right: barrel },
          right: step,
        }
      : {
          operator: "-",
          left: length,
          right: { operator: "*", left: barrel, right: 0.55 },
        };

  return declareLongGun(
    kind,
    hold,
    kind === "musket"
      ? declareMusketAction(step)
      : kind === "rifle"
        ? declareBoltAction()
        : kind === "leverAction"
          ? declareLeverAction()
          : declareSlidingAction(kind),
    params.location,
    params.id,
    draw,
  );
}
