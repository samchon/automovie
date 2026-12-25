import type { IAutoMovieModelBand, IAutoMovieModelValue } from "@automovie/interface";

import { CARE_ITEM_BANDS } from "./CARE_ITEM_BANDS";
import type { GroomingPropDrawDimension } from "./GroomingPropDrawDimension";
import type { GroomingPropDrawKind } from "./GroomingPropDrawKind";

/**
 * Applicable free measurements by kind. A selected tube model supplies the
 * length band.
 */
export const GROOMING_PROP_DRAW_BANDS: Readonly<
  Record<GroomingPropDrawKind, Readonly<Partial<Record<GroomingPropDrawDimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>
> = CARE_ITEM_BANDS;
