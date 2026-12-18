import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeHandgun } from "../../models/weapons/AutoMovieArchetypeHandgun";
import { HANDGUN_BANDS } from "../firearm-geometry/HANDGUN_BANDS";
import { HANDGUN_MODELS } from "../firearm-geometry/HANDGUN_MODELS";
import { declareFlintlockPistol } from "../firearm-geometry/declareFlintlockPistol";
import { declarePistol } from "../firearm-geometry/declarePistol";
import { declareRevolver } from "../firearm-geometry/declareRevolver";
import { HANDGUN_AMMUNITION } from "./HANDGUN_AMMUNITION";
import { HANDGUN_SIGHTS } from "./HANDGUN_SIGHTS";
import { HANDGUN_UNITS } from "./HANDGUN_UNITS";

/**
 * Draw and compile a self-loading pistol, a revolver or a flintlock pistol, one
 * of its frame's read models whole. A GLOCK's sights set its sight radius.
 */
export function createHandgunArchetype(
  params: AutoMovieArchetypeHandgun.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeHandgun.Affordance,
  AutoMovieArchetypeHandgun.Dimension
> {
  const { fullSize, compact, revolver, flintlock } = HANDGUN_MODELS;
  const g17 = HANDGUN_SIGHTS.g17!;
  const g19 = HANDGUN_SIGHTS.g19!;
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "handgun",
    units: HANDGUN_UNITS,
    seed,
    fixed: params,
    choices: {
      frame: {
        value: params.frame,
        options: {
          fullSize: {
            bands: HANDGUN_BANDS.fullSize,
            choices: {
              model: {
                value: params.model,
                options: {
                  g17: {
                    figures: fullSize.g17,
                    choices: {
                      sights: {
                        value: params.sights,
                        options: {
                          polymer: { figures: g17.polymer },
                          steel: { figures: g17.steel },
                          gns: { figures: g17.gns },
                        },
                      },
                    },
                  },
                  p320m17: { figures: fullSize.p320m17 },
                },
              },
            },
          },
          compact: {
            bands: HANDGUN_BANDS.compact,
            choices: {
              model: {
                value: params.model,
                options: {
                  g19: {
                    figures: compact.g19,
                    choices: {
                      sights: {
                        value: params.sights,
                        options: {
                          polymer: { figures: g19.polymer },
                          steel: { figures: g19.steel },
                          gns: { figures: g19.gns },
                        },
                      },
                    },
                  },
                  p320m18: { figures: compact.p320m18 },
                },
              },
            },
          },
          revolver: {
            bands: HANDGUN_BANDS.revolver,
            choices: {
              model: {
                value: params.model,
                options: {
                  saa75: { figures: revolver.saa75 },
                  vaquero5104: { figures: revolver.vaquero5104 },
                },
              },
            },
          },
          flintlock: {
            bands: HANDGUN_BANDS.flintlock,
            choices: {
              model: {
                value: params.model,
                options: {
                  lightDragoon: { figures: flintlock.lightDragoon },
                  seaService: { figures: flintlock.seaService },
                },
              },
            },
          },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  const rounds: number =
    params.loaded === true ? HANDGUN_AMMUNITION[params.frame] : 0;
  return AutoMovieArchetype.compile(
    params.frame === "revolver"
      ? declareRevolver(dimensions.value, rounds, params.id)
      : params.frame === "flintlock"
        ? declareFlintlockPistol(dimensions.value, rounds, params.id)
        : declarePistol(dimensions.value, params.frame, rounds, params.id),
  );
}
