import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { AutoMovieKinematicsFramePlaying } from "../../services/AutoMovieKinematicsFramePlaying";

/** Place the followed frames at a second, as seen from one side. One without a place there is `null`. */
export type FramePlacer = (
  second: number,
  side: AutoMovieCompilerSide,
) => readonly (AutoMovieKinematicsFramePlaying.IFrame | null)[];
