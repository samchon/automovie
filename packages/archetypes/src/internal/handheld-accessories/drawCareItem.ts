import type {
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import { GROOMING_PROP_DRAW_BANDS } from "./GROOMING_PROP_DRAW_BANDS";
import { GROOMING_PROP_DRAW_MODELS } from "./GROOMING_PROP_DRAW_MODELS";
import { GROOMING_PROP_DRAW_TUBE_LENGTHS } from "./GROOMING_PROP_DRAW_TUBE_LENGTHS";
import { GROOMING_PROP_DRAW_UNITS } from "./GROOMING_PROP_DRAW_UNITS";
import type { GroomingPropDrawDimension } from "./GroomingPropDrawDimension";
import type { GroomingPropDrawFigures } from "./GroomingPropDrawFigures";
import type { GroomingPropDrawKind } from "./GroomingPropDrawKind";
import type { GroomingPropDrawModel } from "./GroomingPropDrawModel";

/**
 * The dimensions of a personal-care item.
 *
 * A tube is one of Alltub's diameters with its length in that diameter's own
 * range. A razor is one of the two razors read, whole.
 */
export function drawCareItem(
  kind: GroomingPropDrawKind,
  params: Readonly<Partial<Record<GroomingPropDrawDimension, number>>> & {
    readonly model?: GroomingPropDrawModel;
  },
  seed: number | undefined,
): IAutoMovieModelDraw<
  GroomingPropDrawDimension,
  { kind: GroomingPropDrawKind; model?: GroomingPropDrawModel }
> {
  const option = (
    name: GroomingPropDrawKind,
  ): IAutoMovieModelOption<GroomingPropDrawDimension> => ({
    bands: GROOMING_PROP_DRAW_BANDS[name],
    choices: {
      model: {
        value: params.model,
        options: Object.fromEntries(
          Object.entries<GroomingPropDrawFigures>(
            GROOMING_PROP_DRAW_MODELS[name] ?? {},
          ).map(([model, figures]) => {
            const length =
              GROOMING_PROP_DRAW_TUBE_LENGTHS[model as GroomingPropDrawModel];
            return [
              model,
              length === undefined
                ? { figures }
                : { figures, bands: { length } },
            ];
          }),
        ),
      },
    },
  });
  return {
    family: "careItem",
    units: GROOMING_PROP_DRAW_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: kind,
        options: {
          tissue: option("tissue"),
          comb: option("comb"),
          toothbrush: option("toothbrush"),
          tube: option("tube"),
          razor: option("razor"),
          lipstick: option("lipstick"),
        },
      },
    },
  };
}
