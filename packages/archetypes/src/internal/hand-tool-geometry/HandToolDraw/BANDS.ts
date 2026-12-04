import type { IAutoMovieArchetypeBand } from "../../../core/IAutoMovieArchetypeBand";
import { TOOL_BANDS } from "../../../props/constants/TOOL_BANDS";

import type { Kind } from "./Kind";
import type { Dimension } from "./Dimension";

/**
 * Finite applicable hand-tool measurements by kind. Knife shape and mass come
 * from a model row.
 */
export const BANDS: Readonly<
  Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieArchetypeBand>>>>
> = TOOL_BANDS;
