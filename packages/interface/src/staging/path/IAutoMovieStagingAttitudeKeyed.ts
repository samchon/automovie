import type { IAutoMovieQuaternion } from "../../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieInstantReference } from "../term/IAutoMovieInstantReference";

/** Attitudes at moments, joined with continuous turning speed. */
export interface IAutoMovieStagingAttitudeKeyed {
  /** The variant. */
  readonly type: "keyed";

  /**
   * The keys in order of time.
   *
   * @minItems 1
   */
  readonly keys: readonly IAutoMovieStagingAttitudeKeyed.IKey[];
}
export namespace IAutoMovieStagingAttitudeKeyed {
  /** One attitude. */
  export interface IKey {
    /** When. */
    readonly at: IAutoMovieInstantReference;

    /** The frame's attitude in the frame in which the way is stated. */
    readonly rotation: IAutoMovieQuaternion;

    /**
     * Its turning speed in the axes of that frame, degrees per second. Absent, it
     * follows from the neighbouring keys.
     */
    readonly rate?: IAutoMovieVector3;
  }
}
