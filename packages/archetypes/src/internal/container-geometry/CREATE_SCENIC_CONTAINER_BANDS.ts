import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { ScenicContainerRecipe } from "./ScenicContainerRecipe";

import type { CreateScenicContainerKind } from "./CreateScenicContainerKind";
import type { CreateScenicContainerDimension } from "./CreateScenicContainerDimension";

/**
 * Illustrative sizing bands and their sources by kind.
 */
export const CREATE_SCENIC_CONTAINER_BANDS: Readonly<
  Record<CreateScenicContainerKind, Readonly<Record<CreateScenicContainerDimension, IAutoMovieArchetypeBand>>>
> = ScenicContainerRecipe.BANDS;
