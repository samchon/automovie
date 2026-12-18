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
 * models whole.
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
  const option = (
    name: SmokingPropDrawKind,
  ): IAutoMovieModelOption<SmokingPropDrawDimension> => ({
    bands: SMOKING_PROP_DRAW_BANDS[name],
    choices: {
      model: {
        value: params.model,
        options: Object.fromEntries(
          Object.entries<SmokingPropDrawFigures>(
            SMOKING_PROP_DRAW_MODELS[name] ?? {},
          ).map(([model, figures]) => [model, { figures }]),
        ),
      },
    },
  });
  return {
    family: "smoking",
    units: SMOKING_PROP_DRAW_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: kind,
        options: {
          cigarette: option("cigarette"),
          lighter: option("lighter"),
        },
      },
    },
  };
}
