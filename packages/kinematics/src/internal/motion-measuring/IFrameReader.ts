import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { IPlayback } from "../staged-motion/IPlayback";
import type { IFrameReading } from "./IFrameReading";

/** Read the selected bodies, including entrants at their stated start when requested. */
export interface IFrameReader {
  (
    second: number,
    side: AutoMovieCompilerSide,
    stated?: boolean,
  ): IFrameReading;
  readonly playback?: IPlayback;
}
