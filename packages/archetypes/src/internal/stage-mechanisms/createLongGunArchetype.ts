import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelDimensions } from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeLongGun } from "../../weapons/AutoMovieArchetypeLongGun";
import { LONG_GUN_BANDS } from "../firearm-geometry/LONG_GUN_BANDS";
import { LONG_GUN_MODELS } from "../firearm-geometry/LONG_GUN_MODELS";
import { declareBoltAction } from "../firearm-geometry/declareBoltAction";
import { declareLeverAction } from "../firearm-geometry/declareLeverAction";
import { declareLongGun } from "../firearm-geometry/declareLongGun";
import { declareMusketAction } from "../firearm-geometry/declareMusketAction";
import { declareSlidingAction } from "../firearm-geometry/declareSlidingAction";
import { sumDrawnSizes } from "../firearm-geometry/sumDrawnSizes";
import { LONG_GUN_LOCK_ESTIMATES } from "./LONG_GUN_LOCK_ESTIMATES";
import { LONG_GUN_LOCK_PIPES } from "./LONG_GUN_LOCK_PIPES";
import { LONG_GUN_UNITS } from "./LONG_GUN_UNITS";

/**
 * Draw and compile a carbine, a pump shotgun, a musket, a bolt-action rifle or
 * a lever action. A carbine, a musket and a rifle are one of their read models
 * whole.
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
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeLongGun.Affordance,
  AutoMovieArchetypeLongGun.Dimension
> {
  const carbine = LONG_GUN_MODELS.carbine!;
  const rifle = LONG_GUN_MODELS.rifle!;
  const drawn = AutoMovieCoreModelCompiler.draw({
    family: "longGun",
    units: LONG_GUN_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          carbine: {
            bands: LONG_GUN_BANDS.carbine,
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
          },
          shotgun: { bands: LONG_GUN_BANDS.shotgun },
          musket: {
            bands: LONG_GUN_BANDS.musket,
            choices: {
              model: {
                value: params.model,
                options: {
                  shortLand: { figures: LONG_GUN_MODELS.musket!.shortLand },
                },
              },
            },
          },
          rifle: {
            bands: LONG_GUN_BANDS.rifle,
            choices: {
              model: {
                value: params.model,
                options: {
                  m1903: { figures: rifle.m1903 },
                  kar98k: { figures: rifle.kar98k },
                },
              },
            },
          },
          leverAction: { bands: LONG_GUN_BANDS.leverAction },
        },
      },
    },
  });
  if (!drawn.success) return drawn;
  const dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeLongGun.Dimension> =
    drawn.value;
  const { length, barrel, lengthOfPull, travel } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeLongGun.Dimension, number>
    >;
  const { kind } = params;
  const front: number = LONG_GUN_LOCK_ESTIMATES.rod.pipe;
  const step: number = sumDrawnSizes(-front / LONG_GUN_LOCK_PIPES, [
    1 / LONG_GUN_LOCK_PIPES,
    barrel,
  ]);
  return AutoMovieArchetype.compile(
    declareLongGun(
      dimensions,
      kind,
      kind === "musket"
        ? sumDrawnSizes(0, [1, length], [-1, barrel], [1, step])
        : sumDrawnSizes(0, [1, length], [-0.55, barrel]),
      kind === "musket"
        ? declareMusketAction(barrel, step)
        : kind === "rifle"
          ? declareBoltAction()
          : kind === "leverAction"
            ? declareLeverAction(lengthOfPull)
            : declareSlidingAction(kind, travel),
      params.id,
    ),
  );
}
