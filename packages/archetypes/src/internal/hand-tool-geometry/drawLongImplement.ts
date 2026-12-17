import type {
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import { LONG_IMPLEMENT_DRAW_BANDS } from "./LONG_IMPLEMENT_DRAW_BANDS";
import { LONG_IMPLEMENT_DRAW_MODELS } from "./LONG_IMPLEMENT_DRAW_MODELS";
import { LONG_IMPLEMENT_DRAW_UNITS } from "./LONG_IMPLEMENT_DRAW_UNITS";
import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";
import type { LongImplementDrawFigures } from "./LongImplementDrawFigures";
import type { LongImplementDrawKind } from "./LongImplementDrawKind";
import type { LongImplementDrawModel } from "./LongImplementDrawModel";

/**
 * The dimensions of a long implement. A fishing rod is one of Daiwa's Ninja X
 * spinning rods whole.
 */
export function drawLongImplement(
  kind: LongImplementDrawKind,
  params: Readonly<Partial<Record<LongImplementDrawDimension, number>>> & {
    readonly model?: LongImplementDrawModel;
  },
  seed: number | undefined,
): IAutoMovieModelDraw<
  LongImplementDrawDimension,
  { kind: LongImplementDrawKind; model?: LongImplementDrawModel }
> {
  const option = (
    name: LongImplementDrawKind,
  ): IAutoMovieModelOption<LongImplementDrawDimension> => ({
    bands: LONG_IMPLEMENT_DRAW_BANDS[name],
    choices: {
      model: {
        value: params.model,
        options: Object.fromEntries(
          Object.entries<LongImplementDrawFigures>(
            LONG_IMPLEMENT_DRAW_MODELS[name] ?? {},
          ).map(([model, figures]) => [model, { figures }]),
        ),
      },
    },
  });
  return {
    family: "longTool",
    units: LONG_IMPLEMENT_DRAW_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: kind,
        options: {
          broom: option("broom"),
          mop: option("mop"),
          shovel: option("shovel"),
          forestAxe: option("forestAxe"),
          fishingRod: option("fishingRod"),
          spongeRammer: option("spongeRammer"),
          worm: option("worm"),
          trailHandspike: option("trailHandspike"),
          sling: option("sling"),
          atlatl: option("atlatl"),
        },
      },
    },
  };
}
