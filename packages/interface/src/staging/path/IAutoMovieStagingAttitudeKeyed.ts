import type { IAutoMovieQuaternion } from "../../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieInstantReference } from "../term/IAutoMovieInstantReference";
import type { IAutoMovieStagingRotation } from "../term/IAutoMovieStagingRotation";
import type { IAutoMovieStagingVector3 } from "../term/IAutoMovieStagingVector3";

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

  /**
   * Whether the frame also turns, by the least turn, from up to the direction in which its
   * support pushes: along its acceleration less gravity. Speeding up, braking, turning and
   * bending up or down then all press straight into the support. Absent, it does not.
   */
  readonly balanced?: true;
}
export namespace IAutoMovieStagingAttitudeKeyed {
  /** One attitude. */
  export interface IKey {
    /** When. */
    readonly at: IAutoMovieInstantReference;

    /** The frame's attitude in the frame in which the way is stated. */
    readonly rotation: IAutoMovieStagingRotation;

    /**
     * Its turning speed in the axes of that frame, degrees per second. Absent, it
     * follows from the neighbouring keys.
     */
    readonly rate?: IAutoMovieStagingVector3;

    /**
     * Attitude and angular velocity in degrees per second just before this key.
     * The ordinary fields apply from the key on. Absent, the turn joins continuously.
     */
    readonly incoming?: {
      readonly rotation: IAutoMovieQuaternion;
      readonly rate: IAutoMovieVector3;
    };
  }
}
