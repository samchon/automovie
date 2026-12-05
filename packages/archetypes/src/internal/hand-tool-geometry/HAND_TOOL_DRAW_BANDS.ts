import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { TOOL_BANDS } from "./TOOL_BANDS";

import type { HandToolDrawKind } from "./HandToolDrawKind";
import type { HandToolDrawDimension } from "./HandToolDrawDimension";

/**
 * Finite applicable hand-tool measurements by kind. Knife shape and mass come
 * from a model row.
 */
export const HAND_TOOL_DRAW_BANDS: Readonly<
  Record<HandToolDrawKind, Readonly<Partial<Record<HandToolDrawDimension, IAutoMovieArchetypeBand>>>>
> = TOOL_BANDS;
