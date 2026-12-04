import type { IAutoMovieArchetypeBand } from "../../../core/IAutoMovieArchetypeBand";
import { ScenicContainerRecipe } from "../ScenicContainerRecipe";

import type { Kind } from "./Kind";
import type { Dimension } from "./Dimension";

/**
 * Illustrative sizing bands and their sources by kind.
 */
export const BANDS: Readonly<
  Record<Kind, Readonly<Record<Dimension, IAutoMovieArchetypeBand>>>
> = ScenicContainerRecipe.BANDS;
