import type {
  IAutoMovieCompiledEffect,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerGarmentInspection,
  IAutoMovieCompilerReader,
  IAutoMovieEffectSample,
  IAutoMovieGarmentHistory,
  IAutoMovieLowerWaterFeature,
  IAutoMovieMaterializeCompiledEffects,
  IAutoMovieResult,
  IAutoMovieWaterFeatureFrame,
} from "..";
import type { IAutoMovieCompilerMotion } from "./IAutoMovieCompilerMotion";

/** Water, effects and recorded cloth at a time of their own clock. */
export interface IAutoMovieCompilerMotionPhysics
  extends IAutoMovieCompilerGarmentInspection {
  /**
   * Bind a water feature to its domain. Reuse the domain step across views.
   * Camera distance selects spray detail independently of the physical solve.
   */
  water(
    input: Pick<IAutoMovieLowerWaterFeature.IProps, "feature" | "domain">,
  ): IAutoMovieResult<
    IAutoMovieCompilerReader<
      Pick<IAutoMovieLowerWaterFeature.IProps, "time" | "cameraDistance">,
      IAutoMovieResult<IAutoMovieWaterFeatureFrame, IAutoMovieCompilerFinding, null>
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

  /** Bind externally recorded particles to panel charts without running a cloth solve. */
  garment(
    input: IAutoMovieCompilerMotion.IGarment,
  ): IAutoMovieResult<IAutoMovieGarmentHistory, IAutoMovieCompilerFinding, null>;
}
