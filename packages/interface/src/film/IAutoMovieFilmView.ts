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
import type { IAutoMovieMedium } from "../scene/IAutoMovieMedium";
import type { IAutoMovieStagedMotion } from "../staging/compiled/IAutoMovieStagedMotion";
import type { IAutoMovieStagedSample } from "../staging/compiled/IAutoMovieStagedSample";
import type { IAutoMovieFontSource } from "../typography";

/** A resolved shot at one source instant, with no dependency on an edit. */
export interface IAutoMovieFilmView {
  readonly shotId: string;
  /** Seconds since the start of this shot's source interval. */
  readonly shotSecond: number;
  /** The bodies of the scene. */
  readonly staged: IAutoMovieFilmView.IStaged;
  /** Null for a scene without an environment. */
  readonly environment: IAutoMovieCompiledEnvironment | null;
  /** True when a cut, pickup or joint sample can change this shot's drawn layout. */
  readonly environmentChanges?: boolean;
  /** Identity before the riding frames are applied, so mounted draws can follow a moving parent in place. */
  readonly ridingLayoutKey?: string;
  /** Retained rest draws for the stage, including generated terrain and construction. */
  readonly draws: readonly IAutoMovieCompilerEnvironment.IDraw[];
  /** Retained instanced prototype sets for the stage, memoized once per compiled environment. */
  readonly instances?: readonly IAutoMovieCompilerEnvironment.IInstances[];
  /**
   * World-space rigid deltas from rest to posed frame per static placement
   * belonging to a riding child space at {@link shotSecond}.
   */
  readonly ridingPlacementDeltas?: Readonly<Record<string, IAutoMovieRigidTransform>>;
  /** Selected or unfiltered lighting. Null for a shot with no illumination sources. */
  readonly lighting: Omit<IAutoMovieEnvironmentLightSet, "id"> | null;
  /** Evaluated participating media at {@link shotSecond}. Absent or empty is clear air. */
  readonly media?: readonly IAutoMovieMedium[];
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
    /** Resolved playback state for each screen layer (`feed`, `shot`, `footage`) on this graphic. */
    readonly screenLayers?: readonly IAutoMovieFilmView.IScreenLayer[];
  }

  /** Resolved playback state of one screen layer (`feed`, `shot`, or `footage`) at the view instant. */
  export interface IScreenLayer {
    /**
     * Zero-based layer index inside {@link IGraphic.graphic}'s `layers` array.
     *
     * @minimum 0
     * @multipleOf 1
     */
    readonly index: number;
    readonly kind: "feed" | "shot" | "footage";
    /** True when recursion or cyclic self-feed suppresses nested display rendering. */
    readonly renderBackgroundOnly: boolean;
    /** True when playback is outside source bounds or unavailable and renders dark. */
    readonly dark: boolean;
    /** Target shot id for `feed` or `shot` layers when present. */
    readonly shot?: string;
    /** Resolved source second in the target shot or footage, or `null` when dark. */
    readonly sourceSecond: number | null;
    /** Resolved source frame index, or `null` when dark or unquantized. */
    readonly frameIndex: number | null;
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
   * +X points right and +Y points up.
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
