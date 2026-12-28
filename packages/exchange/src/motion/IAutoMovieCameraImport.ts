import type {
  IAutoMovieFilmView,
  IAutoMovieMotionImport,
  IAutoMovieQuaternion,
  IAutoMovieResolvedCamera,
  IAutoMovieTrack,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieGltfInspection } from "../model/IAutoMovieGltfInspection";

/**
 * Imported glTF/GLB camera tracks preserving source units (metres), source
 * keyframe clocks (seconds), hierarchical node poses, animated lens parameters
 * and optional optical distortion metadata (#8802).
 */
export interface IAutoMovieCameraImport {
  /** Content receipt, loaded external resources and import findings. */
  readonly reading: IAutoMovieMotionImport.IReading;
  /** Imported camera-bearing nodes in source order. */
  readonly cameras: readonly IAutoMovieCameraImport.ICamera[];
  /** Format faults, omitted channels or rectilinear projection notes. */
  readonly findings: readonly IAutoMovieGltfInspection.IFinding[];
}

export namespace IAutoMovieCameraImport {
  /** Rational frame rate stated by the source, when present. */
  export interface IFrameRate {
    readonly numerator: number;
    readonly denominator: number;
  }

  /** Source timing metadata in seconds without resampling. */
  export interface IClock {
    readonly unit: "seconds";
    readonly startSeconds: number;
    readonly endSeconds: number;
    readonly keyTimes: readonly number[];
    readonly rate: IFrameRate | null;
  }

  /** Brown-Conrady radial and tangential lens distortion coefficients preserved as source data. */
  export interface IDistortion {
    readonly k1: number;
    readonly k2: number;
    readonly p1: number;
    readonly p2: number;
    readonly k3: number;
  }

  /** Local rest transform of one node along a camera's parent chain (metres). */
  export interface INodeRest {
    readonly id: string;
    readonly name: string | null;
    readonly translation: IAutoMovieVector3;
    readonly rotation: IAutoMovieQuaternion;
    readonly scale: IAutoMovieVector3;
  }

  /** Perspective or orthographic lens parameters in glTF units (radians, metres, millimetres). */
  export interface ILens {
    readonly type: "perspective" | "orthographic";
    /** Full vertical field of view in radians (perspective only). */
    readonly yfov: number | null;
    /** Viewport width divided by height (perspective only, null if omitted). */
    readonly aspectRatio: number | null;
    /** Orthographic half-width in metres (orthographic only). */
    readonly xmag: number | null;
    /** Orthographic half-height in metres (orthographic only). */
    readonly ymag: number | null;
    /** Near clipping plane distance in metres. */
    readonly znear: number;
    /** Far clipping plane distance in metres (null for infinite perspective). */
    readonly zfar: number | null;
    /** Sensor height in millimetres when declared by source or caller. */
    readonly sensorHeightMm: number | null;
    /** Sensor width in millimetres when declared or derived from sensorHeightMm * aspectRatio. */
    readonly sensorWidthMm: number | null;
    /** Derived focal length in millimetres when perspective yfov and sensorHeightMm are known. */
    readonly focalLengthMm: number | null;
    /** Horizontal optical principal-point shift in millimetres (default 0). */
    readonly shiftXMm: number;
    /** Vertical optical principal-point shift in millimetres (default 0). */
    readonly shiftYMm: number;
  }

  /** Animated lens parameter channel decoded from `KHR_animation_pointer`. */
  export interface ILensTrack {
    readonly property: "yfov" | "aspectRatio" | "znear" | "zfar" | "xmag" | "ymag";
    readonly times: readonly number[];
    readonly values: readonly number[];
    readonly interpolation: IAutoMovieTrack["interpolation"];
  }

  /** One imported camera attached to a node hierarchy with its pose and lens tracks. */
  export interface ICamera {
    readonly id: string;
    readonly name: string | null;
    readonly nodeId: string;
    readonly nodeName: string | null;
    readonly type: "perspective" | "orthographic";
    readonly units: "metres";
    readonly clock: IClock;
    readonly restLens: ILens;
    readonly lensTracks: readonly ILensTrack[];
    readonly distortion: IDistortion | null;
    /** Ordered root-to-camera rest nodes for world-transform composition. */
    readonly parentChain: readonly INodeRest[];
    /** Translation, rotation and scale tracks affecting nodes in `parentChain`. */
    readonly poseTracks: readonly IAutoMovieTrack[];
  }

  /** Optional caller-supplied sensor/aspect values when the source glTF camera omits them. */
  export interface ISampleOptions {
    /** Sensor height in millimetres if not declared in source extras (never guessed). */
    readonly sensorHeightMm?: number;
    /** Aspect ratio override/fallback when perspective camera omits `aspectRatio`. */
    readonly aspectRatio?: number;
    /** Finite far plane in metres when perspective camera omits `zfar`. */
    readonly defaultFarMeters?: number;
  }

  /** Evaluated world-space camera pose, lens and Film-ready lens projection input at `seconds`. */
  export interface ISample {
    readonly seconds: number;
    readonly camera: IAutoMovieResolvedCamera;
    readonly lens: ILens;
    readonly distortion: IDistortion | null;
    /** Film-compatible lens record when perspective, aspect, finite far and sensor size are known. */
    readonly filmLens: IAutoMovieFilmView["lens"] | null;
  }
}
