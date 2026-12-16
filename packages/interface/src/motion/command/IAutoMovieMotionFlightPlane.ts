import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";

/** Plane translating at constant world velocity during one flight. */
export interface IAutoMovieMotionFlightPlane {
  /**
   * Surface identity within the binding.
   *
   * @minLength 1
   */
  readonly id: string;

  /** A world point on the plane at launch, in metres. */
  readonly point: IAutoMovieVector3;

  /** Nonzero world normal pointing into the free half-space, normalized at binding. */
  readonly normal: IAutoMovieVector3;

  /** World surface velocity in metres per second. */
  readonly velocity: IAutoMovieVector3;
}
