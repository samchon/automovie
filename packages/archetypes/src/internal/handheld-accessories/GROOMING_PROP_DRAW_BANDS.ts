import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { CARE_ITEM_BANDS } from "./CARE_ITEM_BANDS";

import type { GroomingPropDrawKind } from "./GroomingPropDrawKind";
import type { GroomingPropDrawDimension } from "./GroomingPropDrawDimension";

/**
 * Applicable free measurements by kind. A selected tube model supplies the
 * length band.
 */
export const GROOMING_PROP_DRAW_BANDS: Readonly<
  Record<GroomingPropDrawKind, Readonly<Partial<Record<GroomingPropDrawDimension, IAutoMovieArchetypeBand>>>>
> = CARE_ITEM_BANDS;
