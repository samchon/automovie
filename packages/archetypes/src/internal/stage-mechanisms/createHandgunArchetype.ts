import type {
  IAutoMovieModelChoice,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeHandgun } from "../../models/weapons/AutoMovieArchetypeHandgun";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { dressModel } from "../detail-forms/dressModel";
import { HANDGUN_DRESSES } from "../firearm-geometry/HANDGUN_DRESSES";
import { HANDGUN_MODELS } from "../firearm-geometry/HANDGUN_MODELS";
import { declareFlintlockPistol } from "../firearm-geometry/declareFlintlockPistol";
import { declarePistol } from "../firearm-geometry/declarePistol";
import { declareRevolver } from "../firearm-geometry/declareRevolver";
import { drawPistolSlide } from "../firearm-geometry/drawPistolSlide";
import { drawRevolver } from "../firearm-geometry/drawRevolver";
import { HANDGUN_ACTIONS_SIZES } from "./HANDGUN_ACTIONS_SIZES";
import { HANDGUN_AMMUNITION } from "./HANDGUN_AMMUNITION";
import { HANDGUN_COLORS } from "./HANDGUN_COLORS";
import { HANDGUN_SIGHTS } from "./HANDGUN_SIGHTS";
import { HANDGUN_UNITS } from "./HANDGUN_UNITS";

/**
 * Declare a self-loading pistol, a revolver or a flintlock pistol, one of its
 * frame's read models whole. A GLOCK's sights set its sight radius.
 */
export function createHandgunArchetype(
  params: AutoMovieArchetypeHandgun.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeHandgun.Affordance, Dimension> {
  const { detail, load, ...fixed } = params;
  const { fullSize, compact, revolver, flintlock } = HANDGUN_MODELS;
  const g17 = HANDGUN_SIGHTS.g17!;
  const g19 = HANDGUN_SIGHTS.g19!;

  const glockLimits: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {
    triggerTravel: authoredLimit("m", "Author-supplied pistol trigger travel"),
    gripDepth: authoredLimit("m", "Author-supplied pistol grip depth"),
  };
  const sigLimits: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {
    width: authoredLimit("m", "Author-supplied pistol slide width"),
    triggerReach: authoredLimit("m", "Author-supplied pistol trigger reach"),
    ...glockLimits,
  };
  const flintlockLimits: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {
    triggerReach: authoredLimit(
      "m",
      "Author-supplied flintlock pistol trigger reach",
    ),
    triggerTravel: authoredLimit(
      "m",
      "Author-supplied flintlock pistol trigger travel",
    ),
    gripDepth: authoredLimit("m", "Author-supplied flintlock pistol grip depth"),
    mass: authoredLimit("kg", "Author-supplied flintlock pistol mass"),
    ball: authoredLimit("m", "Author-supplied flintlock pistol ball diameter"),
  };
  // It is aimed along its whole barrel.
  const flintlockLaws: NonNullable<IAutoMovieModelOption<Dimension>["laws"]> = {
    sightRadius: { operator: "*", left: { dimension: "barrel" }, right: 1 },
  };
  const rejectSights: Pick<IAutoMovieModelOption<Dimension>, "choices"> =
    params.sights !== undefined
      ? { choices: { sights: { value: params.sights, options: {} } } }
      : {};
  // Another pistol than a read one states all its sizes, and has no maker's sights.
  const own = (
    model: IAutoMovieModelChoice<Dimension>,
    ...more: readonly Dimension[]
  ): NonNullable<IAutoMovieModelOption<Dimension>["choices"]> => {
    const sizes = specimenChoice<Dimension>(
      params.sizes,
      {},
      HANDGUN_UNITS,
      undefined,
      {
        choices: { model },
        fixes: [
          "length",
          "height",
          "width",
          "sightRadius",
          "triggerReach",
          "triggerTravel",
          "gripDepth",
          "mass",
          ...more,
        ],
      },
    );
    const specimenChoices = {
      ...sizes.options.specimen.choices,
      ...rejectSights.choices,
    };
    return {
      sizes: {
        ...sizes,
        options: {
          ...sizes.options,
          specimen: {
            ...sizes.options.specimen,
            choices:
              Object.keys(specimenChoices).length > 0
                ? specimenChoices
                : undefined,
          },
        },
      },
    };
  };

  const draw: IAutoMovieModelDraw<Dimension> = {
    family: "handgun",
    units: HANDGUN_UNITS,
    seed,
    fixed: { ...fixed, ...(params.loaded === true && { load }) },
    ...(params.loaded === true && {
      laws: { load: HANDGUN_AMMUNITION[params.frame] },
      limits: {
        load: {
          unit: "kg", minimum: 0, maximum: null,
          source: "A load cannot subtract weight from the empty frame.",
        },
      } as const,
    }),
    choices: {
      frame: {
        value: params.frame,
        options: {
          fullSize: {
            choices: own({
              value: params.model,
              options: {
                g17: {
                  figures: fullSize.g17,
                  limits: glockLimits,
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
                p320m17: {
                  figures: fullSize.p320m17,
                  limits: sigLimits,
                  ...rejectSights,
                },
              },
            }),
          },
          compact: {
            choices: own({
              value: params.model,
              options: {
                g19: {
                  figures: compact.g19,
                  limits: glockLimits,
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
                p320m18: {
                  figures: compact.p320m18,
                  limits: sigLimits,
                  ...rejectSights,
                },
              },
            }),
          },
          revolver: {
            choices: own({
              value: params.model,
              options: {
                saa75: {
                  figures: revolver.saa75,
                  limits: {
                    triggerTravel: authoredLimit(
                      "m",
                      "Author-supplied revolver trigger travel",
                    ),
                    gripDepth: authoredLimit(
                      "m",
                      "Author-supplied revolver grip depth",
                    ),
                  },
                  ...rejectSights,
                },
                vaquero5104: {
                  figures: revolver.vaquero5104,
                  limits: {
                    height: authoredLimit(
                      "m",
                      "Author-supplied revolver height",
                    ),
                    width: authoredLimit("m", "Author-supplied revolver width"),
                    triggerReach: authoredLimit(
                      "m",
                      "Author-supplied revolver trigger reach",
                    ),
                    triggerTravel: authoredLimit(
                      "m",
                      "Author-supplied revolver trigger travel",
                    ),
                    gripDepth: authoredLimit(
                      "m",
                      "Author-supplied revolver grip depth",
                    ),
                  },
                  laws: {
                    sightRadius: {
                      operator: "+",
                      left: { dimension: "barrel" },
                      right:
                        params.build?.cylinder ?? HANDGUN_ACTIONS_SIZES.cylinder,
                    },
                  },
                  ...rejectSights,
                },
              },
            }, "barrel"),
          },
          flintlock: {
            choices: own({
              value: params.model,
              options: {
                lightDragoon: {
                  figures: flintlock.lightDragoon,
                  limits: flintlockLimits,
                  laws: flintlockLaws,
                  ...rejectSights,
                },
                seaService: {
                  figures: flintlock.seaService,
                  limits: flintlockLimits,
                  laws: flintlockLaws,
                  ...rejectSights,
                },
              },
            }, "barrel", "ball"),
          },
        },
      },
    },
  };

  const rounds = params.loaded === true ? { dimension: "load" } as const : undefined;
  const build = { ...HANDGUN_ACTIONS_SIZES, ...params.build };
  const colors = { ...HANDGUN_COLORS, ...params.colors };
  const model = params.frame === "revolver"
    ? declareRevolver(params.location, rounds, build, colors, params.id, draw)
    : params.frame === "flintlock"
      ? declareFlintlockPistol(
          params.location,
          rounds,
          build,
          colors,
          params.id,
          draw,
        )
      : declarePistol(
          params.location,
          params.frame,
          rounds,
          build,
          colors,
          params.id,
          draw,
        );
  return dressModel(model, detail, HANDGUN_DRESSES[params.frame], () =>
    params.frame === "revolver"
      ? drawRevolver(build)
      : params.frame === "flintlock"
        ? []
        : drawPistolSlide(build),
  );
}

type Dimension = AutoMovieArchetypeHandgun.Dimension;
