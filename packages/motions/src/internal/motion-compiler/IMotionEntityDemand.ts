import type { IAutoMovieMotionEntityReader } from "@automovie/interface";

/** One producer's root and, only for articulated consumers, its placed frames. */
export interface IMotionEntityDemand {
  readonly root: IAutoMovieMotionEntityReader["root"];
  readonly reader: () => IAutoMovieMotionEntityReader;
  /** Detach admission-only indexes. Already bound playback readers stay usable. */
  readonly close: () => void;
}
