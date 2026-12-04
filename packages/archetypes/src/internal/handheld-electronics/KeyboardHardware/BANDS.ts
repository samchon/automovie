import type { IAutoMovieArchetypeBand } from "../../../core/IAutoMovieArchetypeBand";

import type { Kind } from "./Kind";
import type { Dimension } from "./Dimension";

/**
 * The band of each free dimension, by kind: none, every figure is a model's.
 */
export const BANDS: Readonly<
  Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieArchetypeBand>>>>
> = {
  keyboard: {},
  laptop: {},
};
