import type { AutoMovieModelUnit } from "@automovie/interface";

import type { IScenicContainerInputs } from "./IScenicContainerInputs";


/** Each scenic container dimension's unit. */
export const SCENIC_CONTAINER_UNITS: Readonly<
  Record<IScenicContainerInputs.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  depth: "m",
  height: "m",
  mass: "kg",
};
