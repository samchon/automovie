import type {
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import { SMOKING_PROP_DRAW_BANDS } from "./SMOKING_PROP_DRAW_BANDS";
import { SMOKING_PROP_DRAW_MODELS } from "./SMOKING_PROP_DRAW_MODELS";
import { SMOKING_PROP_DRAW_UNITS } from "./SMOKING_PROP_DRAW_UNITS";
import type { SmokingPropDrawDimension } from "./SmokingPropDrawDimension";
import type { SmokingPropDrawFigures } from "./SmokingPropDrawFigures";
import type { SmokingPropDrawKind } from "./SmokingPropDrawKind";
import type { SmokingPropDrawModel } from "./SmokingPropDrawModel";

/**
 * The dimensions of a cigarette or a lighter. A lighter is one of BIC's two
 * models whole; a cigarette requires explicit positive measurements.
 */
export function drawSmoking(
  kind: SmokingPropDrawKind,
  params: Readonly<Partial<Record<SmokingPropDrawDimension, number>>> & {
    readonly model?: SmokingPropDrawModel;
  },
  seed: number | undefined,
): IAutoMovieModelDraw<
  SmokingPropDrawDimension,
  { kind: SmokingPropDrawKind; model?: SmokingPropDrawModel }
> {
  const cigarette: IAutoMovieModelOption<SmokingPropDrawDimension> = {
    bands: SMOKING_PROP_DRAW_BANDS.cigarette,
    limits: {
      length: {
        required: true,
        minimum: 0,
        maximum: null,
        open: "minimum",
        unit: "m",
        source: "Measured cigarette length",
      },
      diameter: {
        required: true,
        minimum: 0,
        maximum: null,
        open: "minimum",
        unit: "m",
        source: "Measured cigarette diameter",
      },
      filter: {
        required: true,
        minimum: 0,
        maximum: "length",
        open: "both",
        unit: "m",
        source: "Measured cigarette filter length inside overall length",
      },
      mass: {
        required: true,
        minimum: 0,
        maximum: null,
        open: "minimum",
        unit: "kg",
        source: "Measured cigarette mass",
      },
    },
    ...(params.model !== undefined
      ? { choices: { model: { value: params.model, options: {} } } }
      : {}),
  };
  const lighter: IAutoMovieModelOption<SmokingPropDrawDimension> = {
    bands: SMOKING_PROP_DRAW_BANDS.lighter,
    choices: {
      model: {
        value: params.model ?? (seed === undefined ? "J26" : undefined),
        options: Object.fromEntries(
          Object.entries<SmokingPropDrawFigures>(
            SMOKING_PROP_DRAW_MODELS.lighter ?? {},
          ).map(([model, figures]) => [model, { figures }]),
        ),
      },
    },
  };
  return {
    family: "smoking",
    units: SMOKING_PROP_DRAW_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: kind,
        options: {
          cigarette,
          lighter,
        },
      },
    },
  };
}
