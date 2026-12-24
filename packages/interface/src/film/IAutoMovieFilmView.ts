import type {
  IAutoMovieFlameCue,
  IAutoMovieResolvedCamera,
  IAutoMovieShotExposure,
  IAutoMovieShotLens,
  IAutoMovieSurfaceGraphic,
} from "../cinematics";
import type { IAutoMovieCompilerEnvironment } from "../compiler";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentLightSet,
} from "../environment";
import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "../geometry";
import type { IAutoMovieMesh } from "../model";
import type { IAutoMoviePerformanceReader } from "../motion";
import type { IAutoMovieStagedMotion } from "../staging/compiled/IAutoMovieStagedMotion";
import type { IAutoMovieStagedSample } from "../staging/compiled/IAutoMovieStagedSample";
import type { IAutoMovieFontSource } from "../typography";

/** A resolved shot at one source instant, with no dependency on an edit. */
export interface IAutoMovieFilmView {
  readonly shotId: string;
  /** Seconds since the start of this shot's source interval. */
  readonly shotSecond: number;
  /** Poses, corrected surfaces and the corresponding absolute film second. */
  readonly performance: IAutoMoviePerformanceReader.ISample;
  /**
   * The bodies of a scene that names a staging. `performance` then holds none. Null or
   * absent for a scene that names a performance.
   */
  readonly staged?: IAutoMovieFilmView.IStaged | null;
  /** Null for a performance without a stage. */
  readonly environment: IAutoMovieCompiledEnvironment | null;
  /** Retained rest draws for the stage, including generated terrain and construction. */
  readonly draws: readonly IAutoMovieCompilerEnvironment.IDraw[];
  /** Selected or unfiltered lighting. Null for a shot with no illumination sources. */
  readonly lighting: Omit<IAutoMovieEnvironmentLightSet, "id"> | null;
  /** One evaluated surface per flame cue, including emitters currently off. */
  readonly flames: readonly IAutoMovieFilmView.IFlame[];
  /** Selected materials at the same shot second and limit side as the picture. */
  readonly practicalSurfaces: readonly IAutoMovieFilmView.ISurface[];
  /** Active keys in track order, selected on the same clock as the materials. */
  readonly surfaceGraphics: readonly IAutoMovieFilmView.IGraphic[];
  /** Font resources belonging to this retained shot. */
  readonly fonts: readonly IAutoMovieFontSource[];
  /** Actual pose after clearance. All optical reads use this pose. */
  readonly camera: IAutoMovieResolvedCamera;
  readonly projection: IAutoMovieFilmView.IProjection;
  /** Positive axial depth in metres. */
  readonly focus: number;
  /** Resolved world point in metres. Null for a distance and between two focus keys. */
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
  /** A motion with the state of all its bodies at the second of the view. */
  export interface IStaged {
    /** The motion. It names the bodies and has their rigs. */
    readonly motion: IAutoMovieStagedMotion;
    /** Its bodies at that second, in the order of the motion. */
    readonly sample: IAutoMovieStagedSample;
  }

  /** Graphic selected for a placed display, including a moving rigid carrier. */
  export interface IGraphic {
    /** Placement id and the surface affordance on that placement. */
    readonly node: string;
    readonly surface: string;
    /**
     * Zero-based key index within this retained shot's track.
     *
     * @minimum 0
     * @multipleOf 1
     */
    readonly key: number;
    readonly graphic: IAutoMovieSurfaceGraphic;
  }

  /** A flame ready to draw on a particular moving placement. */
  export interface IFlame {
    /** Shot-local cue id. */
    readonly id: string;
    /** Stable placement id. */
    readonly node: string;
    /** Emitter frame relative to the placement, in metres. */
    readonly frame: IAutoMovieRigidTransform;
    /** Detached emitter-local geometry in metres. */
    readonly mesh: IAutoMovieMesh;
    /** Evaluated chromaticity and luminance including any glow modulation. */
    readonly emission: IAutoMovieFlameCue.IEmission;
    /**
     * Whether the light comes from all the way through the mesh, as from burning
     * gas, which hides nothing behind it. Otherwise the surface itself glows.
     */
    readonly translucent: boolean;
    /** Whether the requested side of this instant lies in the burning interval. */
    readonly visible: boolean;
  }

  /** Resolved material assignment for one placed model part. */
  export interface ISurface {
    /** Stable placement id. */
    readonly node: string;
    /** Part and material ids belong to the placed model. */
    readonly part: string;
    readonly material: string;
    /** Zero-based material slot of a part that draws several. */
    readonly slot?: number;
  }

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
