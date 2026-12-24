import type {
  IAutoMovieCompilerNode,
  IAutoMovieCompilerUse,
} from "../compiler";
import type { IAutoMovieTrack } from "../core";
import type {
  IAutoMovieEventSound,
  IAutoMovieShotEventContract,
} from "../production";
import type { IAutoMovieScene } from "../scene";
import type { IAutoMovieFontSource } from "../typography";
import type { IAutoMovieEditorialMarker } from "./IAutoMovieEditorialMarker";
import type { IAutoMovieFlameCue } from "./IAutoMovieFlameCue";
import type { IAutoMoviePracticalSurfaceTrack } from "./IAutoMoviePracticalSurfaceTrack";
import type { IAutoMovieSurfaceGraphicTrack } from "./IAutoMovieSurfaceGraphicTrack";
import type {
  IAutoMovieShotBound,
  IAutoMovieShotClearance,
  IAutoMovieShotExposure,
  IAutoMovieShotFocus,
  IAutoMovieShotLens,
  IAutoMovieShotPlacement,
  IAutoMovieShotRegion,
  IAutoMovieShotSolve,
} from "./shot";

/**
 * A camera setup over one scene.
 *
 * OpenTimelineIO 363d71e8a986 clip.cpp:161–189 and Blender a9adc6870907 DNA_camera_types.h:177–269.
 *
 * It is all that is stated about a shot. The film compiles the camera, the
 * tracks and the sounds of the shot from it.
 */
export interface IAutoMovieShot extends IAutoMovieCompilerNode {
  readonly type: "shot";
  /** Display label, null for an unnamed shot. */
  readonly name: string | null;
  /** The scene selects what plays and the environment around it. */
  readonly scene: IAutoMovieCompilerUse<IAutoMovieScene>;
  /** Half-open film range. Its start is shot second zero. */
  readonly source: IAutoMovieShot.ISource;
  /** Empty for an establishing shot. Regions can share a body. */
  readonly subjects: readonly IAutoMovieShotRegion[];
  /** Source events before trimming, scaling and placing repeated occurrences. */
  readonly events?: readonly IAutoMovieShot.IEvent[];
  /** Named source points and ranges in shot-local seconds, before trimming. */
  readonly editorialMarkers?: readonly IAutoMovieEditorialMarker[];
  /**
   * Emitter cues in shot seconds.
   *
   * Each node names one placement. A bound light must belong to the selected
   * lighting and name the same practical socket. Refuse unsupported flame laws.
   */
  readonly flames?: readonly IAutoMovieFlameCue[];
  /** One material track per placed part, keyed in shot seconds. */
  readonly practicalSurfaces?: readonly IAutoMoviePracticalSurfaceTrack[];
  /** One graphic track per placed display surface, keyed in shot seconds. */
  readonly surfaceGraphics?: readonly IAutoMovieSurfaceGraphicTrack[];
  /** Fonts referenced by this shot's graphic keys. */
  readonly fonts?: readonly IAutoMovieFontSource[];
  readonly placement: IAutoMovieShotPlacement;
  readonly solve: IAutoMovieShotSolve;
  readonly lens: IAutoMovieShotLens;
  readonly focus: IAutoMovieShotFocus;
  readonly exposure: IAutoMovieShotExposure;
  /**
   * What the operator turns while the shot runs, keyed in shot seconds.
   *
   * Each track addresses one number of the lens or of the exposure, such as
   * `/lens/focalLength` or `/exposure/iso`. It replaces that number at every instant,
   * and before its first key and after its last one the nearest key holds. No two
   * tracks address one number.
   *
   * A camera with a stated place or a held one zooms. One that is placed by the size
   * of a region in the picture keeps that size, so it travels while the lens changes.
   */
  readonly adjustments?: readonly IAutoMovieTrack[];
  readonly clearance: IAutoMovieShotClearance;
  /** Environment light set id, null for the environment's unfiltered lights. */
  readonly lightSet: string | null;
}

/** Both endpoints resolve against this shot's scene. */
export namespace IAutoMovieShot {
  export interface IEvent extends IAutoMovieCompilerNode {
    readonly at: IAutoMovieShotBound;
    /** When supplied, the realized event must fall inside these inclusive shot seconds. */
    readonly window?: Readonly<IAutoMovieShotEventContract.IWindow>;
    readonly kind: IAutoMovieShotEventContract["kind"];
    readonly subjects: readonly [string, ...string[]];
    readonly predicates?: IAutoMovieShotEventContract["predicates"];
    /** How the event sounds. Omitted: a `contact` sounds from its materials, any other event is silent. */
    readonly sound?: IAutoMovieEventSound;
  }

  /** OpenTimelineIO 363d71e8a986 item.cpp:60–84. */
  export interface ISource {
    readonly start: IAutoMovieShotBound;
    /** Strictly later than start. */
    readonly end: IAutoMovieShotBound;
  }
}
