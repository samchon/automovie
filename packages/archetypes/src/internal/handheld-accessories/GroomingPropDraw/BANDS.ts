import type { IAutoMovieArchetypeBand } from "../../../core/IAutoMovieArchetypeBand";
import { CARE_ITEM_BANDS } from "../../../props/constants/CARE_ITEM_BANDS";

import type { Kind } from "./Kind";
import type { Dimension } from "./Dimension";

/**
 * Applicable free measurements by kind. A selected tube model supplies the
 * length band.
 */
export const BANDS: Readonly<
  Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieArchetypeBand>>>>
> = CARE_ITEM_BANDS;
