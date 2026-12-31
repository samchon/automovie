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
import type { IAutoMovieMesh, IAutoMovieModel } from "../model";
import type { IAutoMovieFormationMotion } from "../production/formation/IAutoMovieFormationMotion";
import type { IAutoMovieFormationSlotMotion } from "../production/formation/IAutoMovieFormationSlotMotion";
import type { IAutoMovieCompiledPopulation } from "../production/population/IAutoMovieCompiledPopulation";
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
   * Crowds of the scene in declared order. Absent at every second when the scene
   * declares none. Empty when none of them could be compiled for this second's place.
   */
  readonly populations?: readonly IAutoMovieFilmView.IPopulation[];
  /** False when {@link populations} has the same crowds at every second of this shot. */
  readonly populationsChange?: boolean;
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

  /** A crowd at the second of the view. */
  export interface IPopulation {
    /**
     * What does not change with the second. All views of a scene in one environment
     * share this object, so a renderer builds it once.
     */
    readonly crowd: IAutoMovieFilmView.ICrowd;

    /** Second on the clock of the scene, at which cues and heroes are read. */
    readonly second: number;

    /** Members whose places are posed at this second. A member on a staged body is listed also while it rests. */
    readonly carried: readonly IAutoMovieFilmView.ICarried[];

    /**
     * Members on staged bodies and on what rides on them, the same array at every second
     * that shows this crowd. A rider that it does not name has no carrier that is known
     * for the whole shot.
     */
    readonly carriers: readonly IAutoMovieFilmView.ICarrier[];
  }

  /** A compiled crowd with its models and all of its cues. */
  export interface ICrowd {
    readonly record: IAutoMovieCompiledPopulation;

    /** Rest models by the `runtimeModel` ids of the record. One that could not be built is absent. */
    readonly models: ReadonlyMap<string, IAutoMovieModel>;

    /** Cues of the unit, naming the record. */
    readonly motions: readonly IAutoMovieFormationMotion[];

    /** Cues of single members, with those that follow from stage marks. */
    readonly slotMotions: readonly IAutoMovieFormationSlotMotion[];

    /** Ascending slots that some view may name in {@link IPopulation.carried}. */
    readonly riders: readonly number[];
  }

  /** Members that one moving place carries. */
  export interface ICarried {
    readonly slots: readonly number[];

    /** World rigid motion from the rest of the place to its pose, metres. It applies after the cues. */
    readonly delta: IAutoMovieRigidTransform;
  }

  /**
   * Members that go rigidly with one link of a staged body as long as it exists, from
   * its pickup on when it has one.
   */
  export interface ICarrier {
    readonly slots: readonly number[];

    /** Id of the body in {@link IStaged.motion}. */
    readonly body: string;

    /** Id of a link of its rig. */
    readonly link: string;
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
