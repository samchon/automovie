import type { IAutoMovieResolvedCamera, IAutoMovieShotExposure, IAutoMovieShotLens } from "../cinematics";
import type { IAutoMovieCompilerEnvironment } from "../compiler";
import type { IAutoMovieVector3 } from "../geometry";
import type { IAutoMovieCompiledEnvironment, IAutoMovieEnvironmentLightSet } from "../environment";
import type { IAutoMoviePerformanceReader } from "../motion";

/** A resolved shot at one source instant, with no dependency on an edit. */
export interface IAutoMovieFilmView {
  readonly shotId: string;
  /** Seconds since the start of this shot's source interval. */
  readonly shotSecond: number;
  /** Poses, corrected surfaces and the corresponding absolute film second. */
  readonly performance: IAutoMoviePerformanceReader.ISample;
  /** Null for a performance without a stage. */
  readonly environment: IAutoMovieCompiledEnvironment | null;
  /** Retained rest draws for the stage, including generated terrain and construction. */
  readonly draws: readonly IAutoMovieCompilerEnvironment.IDraw[];
  /** Selected or unfiltered lighting. Null for a shot with no illumination sources. */
  readonly lighting: Omit<IAutoMovieEnvironmentLightSet, "id"> | null;
  /** Actual pose after clearance. All optical reads use this pose. */
  readonly camera: IAutoMovieResolvedCamera;
  readonly projection: IAutoMovieFilmView.IProjection;
  /** Positive axial depth in metres. */
  readonly focus: number;
  /** Resolved world point in metres. Null for explicit axial distance. */
  readonly focusPoint: IAutoMovieVector3 | null;
  /** Physical lens and photographic settings at the actual pose. */
  readonly lens: Omit<IAutoMovieShotLens, "location">;
  readonly settings: Omit<IAutoMovieShotExposure, "location">;
  /** Entrance pupil diameter in millimetres, independent of exposure gain. */
  readonly pupilDiameter: number;
  /** Linear scene luminance multiplier before the display transform. */
  readonly exposure: number;
}

export namespace IAutoMovieFilmView {
  /**
   * Shifted aperture edges at the near plane in camera metres.
   *
   * +X points right and +Y points up. OpenUSD ab07024aeea8
   * pxr/base/gf/camera.cpp lines 309–337.
   */
  export interface IProjection {
    readonly left: number;
    readonly right: number;
    readonly bottom: number;
    readonly top: number;
    /** Positive clip distances along local −Z, in metres. */
    readonly near: number;
    readonly far: number;
  }
}
