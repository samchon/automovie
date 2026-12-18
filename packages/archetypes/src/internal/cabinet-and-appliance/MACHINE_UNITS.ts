import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeMachine } from "../../models/architecture/interior/AutoMovieArchetypeMachine";

/** Units of the recorded machine dimensions. */
export const MACHINE_UNITS: Readonly<
  Record<AutoMovieArchetypeMachine.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  height: "m",
  depth: "m",
  mass: "kg",
};
