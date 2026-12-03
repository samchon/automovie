import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IAutoMovieEngineMotionChainWave } from "./IAutoMovieEngineMotionChainWave";

/** A side-to-side wave with an envelope, as a fish or an eel swims. */
export interface IAutoMovieEngineMotionChainWaveTransverse
  extends IAutoMovieEngineMotionChainWave.IBase {
  /** Selects a transverse wave. */
  type: "transverse";

  /** The sideways direction in the chain's frame, unit, square to +Z. */
  plane: IAutoMovieVector3;

  /** The midline's amplitude at a distance from the head, metres. */
  amplitude: (distance: number) => number;
}
