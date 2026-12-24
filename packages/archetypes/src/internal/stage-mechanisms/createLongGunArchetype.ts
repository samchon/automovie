import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { LONG_GUN_BANDS } from "../firearm-geometry/LONG_GUN_BANDS";
import { LONG_GUN_BUILD } from "../firearm-geometry/LONG_GUN_BUILD";
import { LONG_GUN_MODELS } from "../firearm-geometry/LONG_GUN_MODELS";
import { declareBoltAction } from "../firearm-geometry/declareBoltAction";
import { declareLeverAction } from "../firearm-geometry/declareLeverAction";
import { declareLongGun } from "../firearm-geometry/declareLongGun";
import { declareMusketAction } from "../firearm-geometry/declareMusketAction";
import { declareSlidingAction } from "../firearm-geometry/declareSlidingAction";
import type { ILongGunLockSizes } from "./ILongGunLockSizes";
import { LONG_GUN_LOCK_PIPES } from "./LONG_GUN_LOCK_PIPES";
import { LONG_GUN_LOCK_SIZES } from "./LONG_GUN_LOCK_SIZES";
import { LONG_GUN_UNITS } from "./LONG_GUN_UNITS";

/**
 * Declare a carbine, a shotgun, a musket, a rifle or a lever action.
 *
 * A carbine, a musket and a rifle are one of their models whole, unless the
 * author gives the sizes of a specimen. The supporting
 * hand takes a musket at its rearmost ramrod pipe and any other gun under the
 * middle of its barrel.
 *
 * @reference The Manual Exercise, as Ordered by His Majesty, in 1764,
 *   https://battlefields.org/learn/primary-sources/manual-exercise-ordered-his-majesty-1764:
 *   the left hand at the swell, the stock's bulge where the ramrod enters it,
 *   taken here as the rearmost pipe.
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
            limits: {
              lengthOfPull: authoredLimit(
                "m",
                "Author-supplied carbine length of pull",
              ),
              sightHeight: authoredLimit(
                "m",
                "Author-supplied carbine sight height",
              ),
            },
            choices: {
              sizes: specimenChoice(
                params.sizes,
                LONG_GUN_BANDS.carbine,
                LONG_GUN_UNITS,
                undefined,
                {
                  choices: {
                    model: {
                      value: params.model,
                      options: {
                        r0977hb: { figures: carbine.r0977hb },
                        r0979: { figures: carbine.r0979 },
                        cr6921: { figures: carbine.cr6921 },
                      },
                    },
                  },
                  fixes: ["mass"],
                },
              ),
            },
          },
          shotgun: {
            choices: {
              sizes: specimenChoice(
                params.sizes,
                LONG_GUN_BANDS.shotgun,
                LONG_GUN_UNITS,
              ),
            },
            limits: {
              travel: authoredLimit("m", "Author-supplied shotgun pump stroke"),
              sightHeight: authoredLimit(
                "m",
                "Author-supplied shotgun sight height",
              ),
              mass: authoredLimit("kg", "Author-supplied shotgun mass"),
            },
          },
          musket: {
            limits: {
              lengthOfPull: authoredLimit(
                "m",
                "Author-supplied musket length of pull",
              ),
              sightHeight: authoredLimit(
                "m",
                "Author-supplied musket sight height",
              ),
              mass: authoredLimit("kg", "Author-supplied musket mass"),
              ball: authoredLimit("m", "Author-supplied musket ball diameter"),
            },
            choices: {
              sizes: specimenChoice(
                params.sizes,
                {},
                LONG_GUN_UNITS,
                undefined,
                {
                  choices: {
                    model: {
                      value: params.model,
                      options: {
                        shortLand: {
                          figures: LONG_GUN_MODELS.musket!.shortLand,
                        },
                      },
                    },
                  },
                  fixes: ["length", "barrel"],
                },
              ),
            },
          },
          rifle: {
            limits: {
              lengthOfPull: authoredLimit(
                "m",
                "Author-supplied rifle length of pull",
              ),
              sightHeight: authoredLimit(
                "m",
                "Author-supplied rifle sight height",
              ),
            },
            choices: {
              sizes: specimenChoice(
                params.sizes,
                {},
                LONG_GUN_UNITS,
                undefined,
                {
                  choices: {
                    model: {
                      value: params.model,
                      options: {
                        m1903: {
                          figures: rifle.m1903,
                          limits: {
                            barrel: authoredLimit(
                              "m",
                              "Author-supplied M1903 barrel length",
                            ),
                          },
                        },
                        kar98k: { figures: rifle.kar98k },
                      },
                    },
                  },
                  fixes: ["length", "barrel", "mass"],
                },
              ),
            },
          },
          leverAction: {
            choices: {
              sizes: specimenChoice(
                params.sizes,
                LONG_GUN_BANDS.leverAction,
                LONG_GUN_UNITS,
              ),
            },
            limits: {
              sightHeight: authoredLimit(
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
  const lock: ILongGunLockSizes = {
    flint: { ...LONG_GUN_LOCK_SIZES.flint, ...params.lock?.flint },
    rod: { ...LONG_GUN_LOCK_SIZES.rod, ...params.lock?.rod },
    stud: { ...LONG_GUN_LOCK_SIZES.stud, ...params.lock?.stud },
    bolt: { ...LONG_GUN_LOCK_SIZES.bolt, ...params.lock?.bolt },
    lever: { ...LONG_GUN_LOCK_SIZES.lever, ...params.lock?.lever },
    breech: { ...LONG_GUN_LOCK_SIZES.breech, ...params.lock?.breech },
  };
  const front: number = lock.rod.pipe;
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

  const build = { ...LONG_GUN_BUILD, ...params.build };
  return declareLongGun(
    kind,
    build,
    lock,
    hold,
    kind === "musket"
      ? declareMusketAction(step, lock, build)
      : kind === "rifle"
        ? declareBoltAction(lock.bolt, build)
        : kind === "leverAction"
          ? declareLeverAction(lock, build)
          : declareSlidingAction(kind, lock.breech, build),
    params.location,
    params.id,
    draw,
  );
}
type Dimension = AutoMovieArchetypeLongGun.Dimension;

type Quantity =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;
