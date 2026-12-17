import type { IAutoMovieModelDraw } from "@automovie/interface";

import { WORN_PROP_DRAW_BANDS } from "./WORN_PROP_DRAW_BANDS";
import { WORN_PROP_DRAW_UNITS } from "./WORN_PROP_DRAW_UNITS";
import type { WornPropDrawDimension } from "./WornPropDrawDimension";
import type { WornPropDrawKind } from "./WornPropDrawKind";

/** The dimensions of a watch, a hat, spectacles or a cycling helmet. */
export function drawWearable(
  kind: WornPropDrawKind,
  params: Readonly<Partial<Record<WornPropDrawDimension, number>>>,
  seed: number | undefined,
): IAutoMovieModelDraw<WornPropDrawDimension> {
  return {
    family: "wearable",
    units: WORN_PROP_DRAW_UNITS,
    seed,
    fixed: params,
    bands: WORN_PROP_DRAW_BANDS[kind],
  };
}
