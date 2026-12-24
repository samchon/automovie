import type { IAutoMovieInspectionDiagnostics } from "./IAutoMovieInspectionDiagnostics";
import type { IAutoMovieInspectionTrailChannel } from "./IAutoMovieInspectionTrailChannel";
import type { IAutoMovieInspectionTrailProjectedPoint } from "./IAutoMovieInspectionTrailProjectedPoint";
import type { IAutoMovieInspectionTrailUnprojectedPoint } from "./IAutoMovieInspectionTrailUnprojectedPoint";

/**
 * One continuous segment of sampled world origins for an inspection path, with
 * whatever else its owners read at the same seconds.
 */
export interface IAutoMovieInspectionTrail {
  /** The object's inspection path. */
  path: string;

  /** The sampled film seconds, ascending. */
  times: number[];

  /** World position of the object's origin at each second, flat xyz in metres. */
  positions: number[];

  /**
   * Whether the sampled origins stay within one micrometre of the first.
   * Unsampled movement and rotation are outside this observation.
   */
  stationary: boolean;

  /**
   * The clock and the picture of each second, in the order of `times`. Absent
   * when the trail was sampled without a film clock and a delivery camera.
   */
  samples?: readonly IAutoMovieInspectionTrail.ISample[];

  /** The quantities their owners read of the object, each with one id. */
  channels: readonly IAutoMovieInspectionTrailChannel[];
}

/** What a trail tells about every object alike. */
export namespace IAutoMovieInspectionTrail {
  /** The clock and the picture of one settled point on the trail. */
  export interface ISample {
    /** Exact film second and the played shot clock when there is one. */
    readonly time: IAutoMovieInspectionDiagnostics.ITime;

    /** Played sequence entry, null for a subject with only a film clock. */
    readonly entry: number | null;

    /** Image location under this sample's own delivery camera. */
    readonly projection: IProjection;
  }

  /** Projection status of a sampled world origin. */
  export type IProjection =
    | IAutoMovieInspectionTrailProjectedPoint
    | IAutoMovieInspectionTrailUnprojectedPoint;
}
