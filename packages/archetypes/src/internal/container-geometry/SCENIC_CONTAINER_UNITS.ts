import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { CreateScenicContainerDimension } from "./CreateScenicContainerDimension";

/**
 * Units used by the dimension draw.
 */
export const SCENIC_CONTAINER_UNITS: Readonly<
  Record<CreateScenicContainerDimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  width: "m",
  depth: "m",
  height: "m",
  mass: "kg",
};
