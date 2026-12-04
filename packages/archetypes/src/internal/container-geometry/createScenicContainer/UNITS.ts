import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import { ScenicContainerRecipe } from "../ScenicContainerRecipe";

import type { Dimension } from "./Dimension";

/**
 * Units used by the dimension draw.
 */
export const UNITS: Readonly<
  Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
> = ScenicContainerRecipe.UNITS;
