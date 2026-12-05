import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import type { CreateScenicContainerDimension } from "./CreateScenicContainerDimension";
import { SCENIC_CONTAINER_UNITS } from "./SCENIC_CONTAINER_UNITS";

/**
 * Units used by the dimension draw.
 */
export const CREATE_SCENIC_CONTAINER_UNITS: Readonly<
  Record<CreateScenicContainerDimension, AutoMovieArchetypeDrawSession.Unit>
> = SCENIC_CONTAINER_UNITS;
