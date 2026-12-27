import type {
  IAutoMovieCompiledEffect,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerReader,
  IAutoMovieEffectSample,
  IAutoMovieLowerFluidFeature,
  IAutoMovieMaterializeCompiledEffects,
  IAutoMovieResult,
  IAutoMovieFluidFeatureFrame,
} from "..";
import type { IAutoMovieCompilerMotion } from "./IAutoMovieCompilerMotion";

/** Fluids and effects at a time of their own clock. */
export interface IAutoMovieCompilerMotionPhysics {
  /**
   * Bind a fluid feature to its domain. A sample holds the same surface and drops
   * from anywhere, so views share it.
   */
  fluid(
    input: Pick<IAutoMovieLowerFluidFeature.IProps, "feature" | "domain">,
  ): IAutoMovieResult<
    IAutoMovieCompilerReader<
      Pick<IAutoMovieLowerFluidFeature.IProps, "time">,
      IAutoMovieResult<IAutoMovieFluidFeatureFrame, IAutoMovieCompilerFinding, null>
    >,
    IAutoMovieCompilerFinding,
    null
  >;

  /**
   * Bind each cue to its zone and recipe. A cue that repeats an id, holds no time or
   * names no single zone or recipe has a finding of its own, and the value holds the
   * streams of all the others.
   */
  effects(
    input: IAutoMovieMaterializeCompiledEffects.IProps,
  ): IAutoMovieResult<readonly IAutoMovieCompiledEffect[], IAutoMovieCompilerFinding>;

  /**
   * Bind one compiled stream. Camera distance affects only the displayed particle subset.
   *
   * An out-of-range clock step or recipe parameter is mended by least change and returned
   * beside its findings so the stream still plays.
   */
  effect(
    effect: IAutoMovieCompiledEffect,
  ): IAutoMovieResult<
    IAutoMovieCompilerMotionPhysics.IEffectReader,
    IAutoMovieCompilerFinding,
    IAutoMovieCompilerMotionPhysics.IEffectReader | null
  >;
}

export namespace IAutoMovieCompilerMotionPhysics {
  /** The bound cue, inactive outside its half-open interval in shot seconds. */
  export interface IEffectReader extends IAutoMovieCompilerReader<
    IAutoMovieCompilerMotion.IEffectTime,
    IAutoMovieResult<IAutoMovieEffectSample, IAutoMovieCompilerFinding, IAutoMovieEffectSample | null>
  > {
    /** Live particle budget after the reported corrections. */
    readonly maxParticles: number;
    /** Instance slots sufficient for every read, bounded by the budget and total emissions. */
    readonly capacity: number;
  }
}
