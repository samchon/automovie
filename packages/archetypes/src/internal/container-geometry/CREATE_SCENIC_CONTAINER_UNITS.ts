import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { ScenicContainerRecipe } from "./ScenicContainerRecipe";

import type { CreateScenicContainerDimension } from "./CreateScenicContainerDimension";

/**
 * Units used by the dimension draw.
 */
export const CREATE_SCENIC_CONTAINER_UNITS: Readonly<
  Record<CreateScenicContainerDimension, AutoMovieArchetypeDrawSession.Unit>
> = ScenicContainerRecipe.UNITS;
