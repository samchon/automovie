import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeHandgun } from "../../models/weapons/AutoMovieArchetypeHandgun";
import { HANDGUN_MODELS } from "../firearm-geometry/HANDGUN_MODELS";
import { declareFlintlockPistol } from "../firearm-geometry/declareFlintlockPistol";
import { declarePistol } from "../firearm-geometry/declarePistol";
import { declareRevolver } from "../firearm-geometry/declareRevolver";
import { HANDGUN_ACTIONS_ESTIMATES } from "./HANDGUN_ACTIONS_ESTIMATES";
import { HANDGUN_AMMUNITION } from "./HANDGUN_AMMUNITION";
import { HANDGUN_SIGHTS } from "./HANDGUN_SIGHTS";
import { HANDGUN_UNITS } from "./HANDGUN_UNITS";

type Dimension = AutoMovieArchetypeHandgun.Dimension;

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

const DEFAULT_MODEL: Readonly<
  Record<AutoMovieArchetypeHandgun.Frame, AutoMovieArchetypeHandgun.Model>
> = {
  fullSize: "g17",
  compact: "g19",
  revolver: "saa75",
  flintlock: "lightDragoon",
};

/**
 * Declare a self-loading pistol, a revolver or a flintlock pistol, one of its
 * frame's read models whole. A GLOCK's sights set its sight radius.
 */
export function createHandgunArchetype(
  params: AutoMovieArchetypeHandgun.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeHandgun.Affordance, Dimension> {
  const { fullSize, compact, revolver, flintlock } = HANDGUN_MODELS;
  const g17 = HANDGUN_SIGHTS.g17!;
  const g19 = HANDGUN_SIGHTS.g19!;
  const fixed: Partial<Record<Dimension, number>> = {};
  if (params.length !== undefined) fixed.length = params.length;
  if (params.height !== undefined) fixed.height = params.height;
  if (params.width !== undefined) fixed.width = params.width;
  if (params.sightRadius !== undefined) fixed.sightRadius = params.sightRadius;
  if (params.triggerReach !== undefined)
    fixed.triggerReach = params.triggerReach;
  if (params.triggerTravel !== undefined)
    fixed.triggerTravel = params.triggerTravel;
  if (params.gripDepth !== undefined) fixed.gripDepth = params.gripDepth;
  if (params.barrel !== undefined) fixed.barrel = params.barrel;
  if (params.ball !== undefined) fixed.ball = params.ball;
  if (params.mass !== undefined) fixed.mass = params.mass;

  const glockLimits: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {
    triggerTravel: positiveLimit("m", "Author-supplied pistol trigger travel"),
    gripDepth: positiveLimit("m", "Author-supplied pistol grip depth"),
  };
  const sigLimits: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {
    width: positiveLimit("m", "Author-supplied pistol slide width"),
    triggerReach: positiveLimit("m", "Author-supplied pistol trigger reach"),
    ...glockLimits,
  };
  const flintlockLimits: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {
    triggerReach: positiveLimit(
      "m",
      "Author-supplied flintlock pistol trigger reach",
    ),
    triggerTravel: positiveLimit(
      "m",
      "Author-supplied flintlock pistol trigger travel",
    ),
    gripDepth: positiveLimit("m", "Author-supplied flintlock pistol grip depth"),
    mass: positiveLimit("kg", "Author-supplied flintlock pistol mass"),
    ball: positiveLimit("m", "Author-supplied flintlock pistol ball diameter"),
  };
  const rejectSights =
    params.sights !== undefined
      ? { choices: { sights: { value: params.sights, options: {} } } }
      : {};
  const modelValue = (frame: AutoMovieArchetypeHandgun.Frame) =>
    params.model ?? (seed === undefined ? DEFAULT_MODEL[frame] : undefined);
  const sightsValue =
    params.sights ?? (seed === undefined ? "polymer" : undefined);

  const draw: IAutoMovieModelDraw<Dimension> = {
    family: "handgun",
    units: HANDGUN_UNITS,
    seed,
    fixed,
    choices: {
      frame: {
        value: params.frame,
        options: {
          fullSize: {
            choices: {
              model: {
                value: modelValue("fullSize"),
                options: {
                  g17: {
                    figures: fullSize.g17,
                    limits: glockLimits,
                    choices: {
                      sights: {
                        value: sightsValue,
                        options: {
                          polymer: { figures: g17.polymer },
                          steel: { figures: g17.steel },
                          gns: { figures: g17.gns },
                        },
                      },
                    },
                  },
                  p320m17: {
                    figures: fullSize.p320m17,
                    limits: sigLimits,
                    ...rejectSights,
                  },
                },
              },
            },
          },
          compact: {
            choices: {
              model: {
                value: modelValue("compact"),
                options: {
                  g19: {
                    figures: compact.g19,
                    limits: glockLimits,
                    choices: {
                      sights: {
                        value: sightsValue,
                        options: {
                          polymer: { figures: g19.polymer },
                          steel: { figures: g19.steel },
                          gns: { figures: g19.gns },
                        },
                      },
                    },
                  },
                  p320m18: {
                    figures: compact.p320m18,
                    limits: sigLimits,
                    ...rejectSights,
                  },
                },
              },
            },
          },
          revolver: {
            choices: {
              model: {
                value: modelValue("revolver"),
                options: {
                  saa75: {
                    figures: revolver.saa75,
                    limits: {
                      triggerTravel: positiveLimit(
                        "m",
                        "Author-supplied revolver trigger travel",
                      ),
                      gripDepth: positiveLimit(
                        "m",
                        "Author-supplied revolver grip depth",
                      ),
                    },
                    ...rejectSights,
                  },
                  vaquero5104: {
                    figures: revolver.vaquero5104,
                    limits: {
                      height: positiveLimit(
                        "m",
                        "Author-supplied revolver height",
                      ),
                      width: positiveLimit("m", "Author-supplied revolver width"),
                      triggerReach: positiveLimit(
                        "m",
                        "Author-supplied revolver trigger reach",
                      ),
                      triggerTravel: positiveLimit(
                        "m",
                        "Author-supplied revolver trigger travel",
                      ),
                      gripDepth: positiveLimit(
                        "m",
                        "Author-supplied revolver grip depth",
                      ),
                    },
                    laws: {
                      sightRadius: {
                        operator: "+",
                        left: { dimension: "barrel" },
                        right: HANDGUN_ACTIONS_ESTIMATES.cylinder,
                      },
                    },
                    ...rejectSights,
                  },
                },
              },
            },
          },
          flintlock: {
            choices: {
              model: {
                value: modelValue("flintlock"),
                options: {
                  lightDragoon: {
                    figures: flintlock.lightDragoon,
                    limits: flintlockLimits,
                    laws: {
                      sightRadius: {
                        operator: "*",
                        left: { dimension: "barrel" },
                        right: 1,
                      },
                    },
                    ...rejectSights,
                  },
                  seaService: {
                    figures: flintlock.seaService,
                    limits: flintlockLimits,
                    laws: {
                      sightRadius: {
                        operator: "*",
                        left: { dimension: "barrel" },
                        right: 1,
                      },
                    },
                    ...rejectSights,
                  },
                },
              },
            },
          },
        },
      },
    },
  };

  const rounds: number =
    params.loaded === true ? HANDGUN_AMMUNITION[params.frame] : 0;
  return params.frame === "revolver"
    ? declareRevolver(params.location, rounds, params.id, draw)
    : params.frame === "flintlock"
      ? declareFlintlockPistol(params.location, rounds, params.id, draw)
      : declarePistol(params.location, params.frame, rounds, params.id, draw);
}
