import type { AutoMovieGeometrySurfaceGapOperations } from "@automovie/geometry";

import type { ITouchSide } from "./ITouchSide";

/** Two surfaces that meet, neither of which stands for a whole plane. */
export interface ITouchPair {
  /** The one in whose axes the touch is read. */
  readonly under: ITouchSide;

  /** The one that touches it. */
  readonly over: ITouchSide;

  /** Buffers for both surfaces. Each reading of the pair fills them anew and hands out none of them. */
  readonly work: AutoMovieGeometrySurfaceGapOperations.ISurfaceGapWorkspace;
}
