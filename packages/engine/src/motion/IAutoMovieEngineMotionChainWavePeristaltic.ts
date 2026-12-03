import type { IAutoMovieEngineMotionChainWave } from "./IAutoMovieEngineMotionChainWave";

/** A wave of lengthening and shortening, as an earthworm crawls. */
export interface IAutoMovieEngineMotionChainWavePeristaltic
  extends IAutoMovieEngineMotionChainWave.IBase {
  /** Selects a peristaltic wave. */
  type: "peristaltic";

  /** A link's greatest change of length over its rest length, 0 to 1. */
  strain: number;

  /** The share of each period a shortened material point is anchored, 0 to 1. */
  duty: number;
}
