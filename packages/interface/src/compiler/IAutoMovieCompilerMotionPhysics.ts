import type {
  IAutoMovieCompiledEffect,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerGarmentInspection,
  IAutoMovieCompilerReader,
  IAutoMovieEffectSample,
  IAutoMovieLowerFluidFeature,
  IAutoMovieMaterializeCompiledEffects,
  IAutoMovieResult,
  IAutoMovieFluidFeatureFrame,
} from "..";
import type { IAutoMovieCompilerMotion } from "./IAutoMovieCompilerMotion";

/** Fluids and effects at a time of their own clock, and measurements of worn cloth. */
export interface IAutoMovieCompilerMotionPhysics
  extends IAutoMovieCompilerGarmentInspection {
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

  /** Resolve each cue against its owner and refuse missing or ambiguous recipes and zones. */
  effects(
    input: IAutoMovieMaterializeCompiledEffects.IProps,
  ): IAutoMovieResult<readonly IAutoMovieCompiledEffect[], IAutoMovieCompilerFinding, null>;

  /** Bind one compiled stream. Camera distance affects only the displayed particle subset. */
  effect(
    effect: IAutoMovieCompiledEffect,
  ): IAutoMovieResult<
    IAutoMovieCompilerReader<
      IAutoMovieCompilerMotion.IEffectTime,
      IAutoMovieResult<IAutoMovieEffectSample, IAutoMovieCompilerFinding, null>
    >,
    IAutoMovieCompilerFinding,
    null
  >;
}
