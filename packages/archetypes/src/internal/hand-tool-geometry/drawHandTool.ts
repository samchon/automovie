import type {
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import { HAND_TOOL_DRAW_BANDS } from "./HAND_TOOL_DRAW_BANDS";
import { HAND_TOOL_DRAW_MODELS } from "./HAND_TOOL_DRAW_MODELS";
import { HAND_TOOL_DRAW_UNITS } from "./HAND_TOOL_DRAW_UNITS";
import type { HandToolDrawDimension } from "./HandToolDrawDimension";
import type { HandToolDrawFigures } from "./HandToolDrawFigures";
import type { HandToolDrawKind } from "./HandToolDrawKind";
import type { HandToolDrawModel } from "./HandToolDrawModel";

/**
 * The dimensions of a hand tool or a piece of cutlery. A table knife is one of
 * the two read knives whole.
 */
export function drawHandTool(
  kind: HandToolDrawKind,
  params: Readonly<Partial<Record<HandToolDrawDimension, number>>> & {
    readonly model?: HandToolDrawModel;
  },
  seed: number | undefined,
): IAutoMovieModelDraw<
  HandToolDrawDimension,
  { kind: HandToolDrawKind; model?: HandToolDrawModel }
> {
  const option = (
    name: HandToolDrawKind,
  ): IAutoMovieModelOption<HandToolDrawDimension> => ({
    bands: HAND_TOOL_DRAW_BANDS[name],
    choices: {
      model: {
        value: params.model,
        options: Object.fromEntries(
          Object.entries<HandToolDrawFigures>(
            HAND_TOOL_DRAW_MODELS[name] ?? {},
          ).map(([model, figures]) => [model, { figures }]),
        ),
      },
    },
  });
  return {
    family: "tool",
    units: HAND_TOOL_DRAW_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: kind,
        options: {
          hammer: option("hammer"),
          saw: option("saw"),
          screwdriver: option("screwdriver"),
          spoon: option("spoon"),
          fork: option("fork"),
          ladle: option("ladle"),
          knife: option("knife"),
          primingWire: option("primingWire"),
        },
      },
    },
  };
}
