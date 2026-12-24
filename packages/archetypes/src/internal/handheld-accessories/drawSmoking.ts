import type {
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import { authoredLimit } from "../authored-measures/authoredLimit";
import { modelChoice } from "../authored-measures/modelChoice";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { SMOKING_PROP_DRAW_MODELS } from "./SMOKING_PROP_DRAW_MODELS";
import { SMOKING_PROP_DRAW_UNITS } from "./SMOKING_PROP_DRAW_UNITS";
import type { SmokingPropDrawDimension } from "./SmokingPropDrawDimension";
import type { SmokingPropDrawKind } from "./SmokingPropDrawKind";
import type { SmokingPropDrawModel } from "./SmokingPropDrawModel";

/**
 * The dimensions of a cigarette or a lighter. A lighter is one of BIC's two
 * models whole or its author's own; a cigarette requires explicit positive
 * measurements.
 */
export function drawSmoking(
  kind: SmokingPropDrawKind,
  params: Readonly<Partial<Record<SmokingPropDrawDimension, number>>> & {
    readonly model?: SmokingPropDrawModel;
  },
  seed: number | undefined,
): IAutoMovieModelDraw<SmokingPropDrawDimension> {
  const cigarette: IAutoMovieModelOption<SmokingPropDrawDimension> = {
    limits: {
      length: authoredLimit("m", "Measured cigarette length"),
      diameter: authoredLimit("m", "Measured cigarette diameter"),
      filter: {
        ...authoredLimit(
          "m",
          "Measured cigarette filter length inside overall length",
        ),
        maximum: "length",
        open: "both",
      },
      mass: authoredLimit("kg", "Measured cigarette mass"),
      pinch: {
        required: true,
        minimum: 0,
        maximum: 1,
        unit: "",
        source: "The fingers hold the paper",
      },
    },
    ...(params.model !== undefined
      ? { choices: { model: { value: params.model, options: {} } } }
      : {}),
  };
  const depth = quantity<SmokingPropDrawDimension>("diameter");
  const within = (
    maximum: SmokingPropDrawDimension | null,
    source: string,
  ) => ({
    ...authoredLimit<SmokingPropDrawDimension>("m", source),
    maximum,
  });
  const lighter: IAutoMovieModelOption<SmokingPropDrawDimension> = {
    laws: {
      wheelDiameter: scaled(0.6, depth),
      wheelWidth: scaled(0.4, quantity("width")),
      buttonDepth: scaled(0.25, depth),
      buttonHeight: scaled(0.3, depth),
    },
    limits: {
      wheelDiameter: within(
        "diameter",
        "The wheel lies within the case's depth",
      ),
      wheelWidth: within("width", "The wheel lies within the case's width"),
      buttonDepth: within(
        "diameter",
        "The button lies within the case's depth",
      ),
      buttonHeight: within(null, "The button stands out of the case"),
      buttonTravel: within(
        "buttonHeight",
        "The button sinks no further than it stands out",
      ),
      flameHeight: within(null, "The flame stands over the lighter"),
    },
    choices: {
      model: modelChoice<SmokingPropDrawDimension>(
        params.model,
        SMOKING_PROP_DRAW_MODELS.lighter!,
        SMOKING_PROP_DRAW_UNITS,
        {
          length: "Measured lighter height",
          width: "Measured lighter width",
          diameter: "Measured lighter depth",
          mass: "Measured lighter mass",
        },
      ),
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
