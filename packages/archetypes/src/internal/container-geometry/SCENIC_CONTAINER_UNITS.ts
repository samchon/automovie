import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeScenicContainer } from "../../models/props/container/AutoMovieArchetypeScenicContainer";

/** Each scenic container dimension's unit. */
export const SCENIC_CONTAINER_UNITS: Readonly<
  Record<AutoMovieArchetypeScenicContainer.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  depth: "m",
  height: "m",
  mass: "kg",
};
