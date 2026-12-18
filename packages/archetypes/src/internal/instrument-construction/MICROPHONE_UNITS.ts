import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeMicrophone } from "../../models/music/AutoMovieArchetypeMicrophone";

/** Each microphone dimension's unit. */
export const MICROPHONE_UNITS: Readonly<
  Record<AutoMovieArchetypeMicrophone.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  head: "m",
  tail: "m",
  minHeight: "m",
  maxHeight: "m",
  boom: "m",
  spread: "m",
  mass: "kg",
};
