import type { IAutoMoviePose } from "../pose/IAutoMoviePose";

/** Immutable snapshot of one posed realistic Human instance's mutable state. */
export interface IAutoMovieHumanSkinInstanceSnapshot {
  /** Pose revision counter at snapshot capture. */
  revision: number;

  /** Deep copy of the active pose. */
  pose: IAutoMoviePose;

  /** Explicit morph-target weight overrides keyed by morph target name. */
  expressionWeights: Readonly<Record<string, number>>;
}
