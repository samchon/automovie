import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";

import type { CreateScenicContainerKind } from "./CreateScenicContainerKind";
import type { CreateScenicContainerDimension } from "./CreateScenicContainerDimension";
import { SCENIC_CONTAINER_BANDS } from "./SCENIC_CONTAINER_BANDS";

/**
 * Illustrative sizing bands and their sources by kind.
 */
export const CREATE_SCENIC_CONTAINER_BANDS: Readonly<
  Record<CreateScenicContainerKind, Readonly<Record<CreateScenicContainerDimension, IAutoMovieArchetypeBand>>>
> = SCENIC_CONTAINER_BANDS;
