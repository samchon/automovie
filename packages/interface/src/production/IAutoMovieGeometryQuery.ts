import type { IAutoMovieFilmTime } from "./IAutoMovieFilmTime";
import type { IAutoMovieGeometrySelector } from "./IAutoMovieGeometrySelector";

/**
 * One bounded geometry question over the current compiled production. Shot
 * times are finite nonnegative seconds; ambiguous recurring actors require an
 * explicit shot. Camera answers project roots and do not prove pixel
 * visibility.
 */
export type IAutoMovieGeometryQuery =
  | IAutoMovieGeometryQuery.IDistance
  | IAutoMovieGeometryQuery.IReach
  | IAutoMovieGeometryQuery.IPose
  | IAutoMovieGeometryQuery.IGround
  | IAutoMovieGeometryQuery.IFormation
  | IAutoMovieGeometryQuery.IEffect
  | IAutoMovieGeometryQuery.IFilmTime
  | IAutoMovieGeometryQuery.ICamera;

/** Named shapes of `IAutoMovieGeometryQuery`. */
export namespace IAutoMovieGeometryQuery {
  /** The `query: "distance"` variant of `IAutoMovieGeometryQuery`. */
  export interface IDistance {
    /** Distance query. */
    query: "distance";

    /** First selector. */
    from: IAutoMovieGeometrySelector;

    /** Second selector. */
    to: IAutoMovieGeometrySelector;

    /** Optional shot that disambiguates recurring actors. */
    shot?: string;

    /** Optional shot-local sample time, zero by default. */
    time?: number;
  }

  /** The `query: "reach"` variant of `IAutoMovieGeometryQuery`. */
  export interface IReach {
    /** Reachability query. */
    query: "reach";

    /** Actor id. */
    actor: string;

    /** Optional shot that disambiguates actors appearing more than once. */
    shot?: string;

    /** Target selector. */
    target: IAutoMovieGeometrySelector;

    /** Optional shot time in seconds. */
    time?: number;
  }

  /** The `query: "pose"` variant of `IAutoMovieGeometryQuery`. */
  export interface IPose {
    /** Resolved pose query. */
    query: "pose";

    /** Actor id. */
    actor: string;

    /** Optional shot id. */
    shot?: string;

    /** Time in seconds. */
    time: number;
  }

  /** The `point` of the `query: "ground"` variant of `IAutoMovieGeometryQuery`. */
  export interface IGroundPoint {
    /** World X in meters. */
    x: number;

    /** World Z in meters. */
    z: number;
  }

  /** The `query: "formation"` variant of `IAutoMovieGeometryQuery`. */
  export interface IFormation {
    /** Compact formation bounds, budget, representative and LOD query. */
    query: "formation";

    /** Formation id. */
    formation: string;

    /** Optional participating shot used for camera-distance LOD summary. */
    shot?: string;

    /** Optional shot-local sample time, zero by default. */
    time?: number;
  }

  /** The `query: "effect"` variant of `IAutoMovieGeometryQuery`. */
  export interface IEffect {
    /** Bounded deterministic effect activity and visibility-risk query. */
    query: "effect";

    /** Existing world effect-zone id. */
    zone: string;

    /** Participating compiled shot id. */
    shot: string;

    /** Shot-local sample time. */
    time: number;

    /** Optional compiled scene-node ids tested against the zone. */
    subjects?: string[];
  }

  /** The `query: "film-time"` variant of `IAutoMovieGeometryQuery`. */
  export interface IFilmTime {
    /** Resolve one film-global frame through the canonical edit timeline. */
    query: "film-time";

    /** Exact global frame or frame-grid second. */
    at: IAutoMovieFilmTime;
  }

  /** The `query: "camera"` variant of `IAutoMovieGeometryQuery`. */
  export interface ICamera {
    /**
     * Camera root-point projection query; pixel occlusion remains a
     * frame-review concern.
     */
    query: "camera";

    /** Shot id. */
    shot: string;

    /** Time in seconds. */
    time: number;

    /** Unique compiled scene-node ids whose animated roots are projected. */
    subjects: string[];
  }

  /** The `query: "ground"` variant of `IAutoMovieGeometryQuery`. */
  export interface IGround {
    /** World-ground query. */
    query: "ground";

    /** Horizontal world point. */
    point: IAutoMovieGeometryQuery.IGroundPoint;
  }
}
