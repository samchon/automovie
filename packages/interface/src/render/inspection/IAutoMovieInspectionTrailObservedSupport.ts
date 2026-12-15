import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";

/** World socket examined in its displayed support's rigid local frame. */
export interface IAutoMovieInspectionTrailObservedSupport {
  /** The socket and support were both observed at this sample. */
  readonly success: true;

  /** Canonical inspection identity of the support. */
  readonly path: string;

  /** The observed socket in local metres of the support. */
  readonly local: IAutoMovieVector3;

  /** Signed normal offset from the declared local anchor, in metres. */
  readonly gap: number;

  /** Magnitude of the tangential offset from that anchor, in metres. */
  readonly slip: number;
}
