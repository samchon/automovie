import type { IAutoMovieSwivelArcs } from "@automovie/interface";

import type { IOuterSwivelRead } from "./IOuterSwivelRead";

/** The sinusoids positive past the ends of an outer angle's interval. */
export type IOuterBounds = (
  read: IOuterSwivelRead,
) => IAutoMovieSwivelArcs.ISinusoid[];
