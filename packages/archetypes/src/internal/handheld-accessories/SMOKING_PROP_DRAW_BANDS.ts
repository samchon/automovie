import type { IAutoMovieModelBand } from "@automovie/interface";

import type { SmokingPropDrawDimension } from "./SmokingPropDrawDimension";
import type { SmokingPropDrawKind } from "./SmokingPropDrawKind";

/**
 * The band of each free dimension, by kind; a lighter's are its model's and
 * a cigarette's dimensions are authored explicitly.
 */
export const SMOKING_PROP_DRAW_BANDS: Readonly<
  Record<SmokingPropDrawKind, Readonly<Partial<Record<SmokingPropDrawDimension, IAutoMovieModelBand>>>>
> = {
  cigarette: {},
  lighter: {},
};
