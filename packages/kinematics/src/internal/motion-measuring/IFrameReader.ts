import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { IFrameReading } from "./IFrameReading";

/** Read the selected bodies, including entrants at their stated start when requested. */
export type IFrameReader = (
  second: number,
  side: AutoMovieCompilerSide,
  stated?: boolean,
) => IFrameReading;
