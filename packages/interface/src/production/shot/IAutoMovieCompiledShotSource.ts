import type { IAutoMovieModel } from "../../model/IAutoMovieModel";
import type { IAutoMovieCompiledFormation } from "../formation/IAutoMovieCompiledFormation";
import type { IAutoMovieFormationMotion } from "../formation/IAutoMovieFormationMotion";
import type { IAutoMovieFormationSlotMotion } from "../formation/IAutoMovieFormationSlotMotion";
import type { IAutoMovieCompiledEffect } from "../scene/IAutoMovieCompiledEffect";
import type { IAutoMovieCompiledInstanceSet } from "../subject/IAutoMovieCompiledInstanceSet";
import type { IAutoMovieShotSourceOutput } from "./IAutoMovieShotSourceOutput";

/**
 * Host-composed shot artifact consumed by render and numerical oracle services.
 * Resolved models and compact populations travel with source-authored scene and
 * motion, so consumers read one supplied snapshot.
 */
export interface IAutoMovieCompiledShotSource extends IAutoMovieShotSourceOutput {
  /** Models required by this shot. */
  models: IAutoMovieModel[];

  /** Compact formation runtimes required by this shot. */
  formations: IAutoMovieCompiledFormation[];

  /** Compact general instance runtimes placed by the production world. */
  instanceSets: IAutoMovieCompiledInstanceSet[];

  /**
   * Compact formation-level cues; the composing host supplies an empty list for
   * none and owns explicit validation.
   */
  formationMotions: IAutoMovieFormationMotion[];

  /**
   * Sparse per-member exceptions; the composing host supplies an empty list for
   * none and owns explicit validation.
   */
  formationSlotMotions: IAutoMovieFormationSlotMotion[];

  /** Compiler-owned deterministic effect runtimes. */
  effects: IAutoMovieCompiledEffect[];
}
