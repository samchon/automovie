import type { IAutoMovieVector3 } from "@automovie/interface";

/** Motion of one body between two neighbouring samples. */
export interface IAttentionStep {
  readonly start: number;
  readonly end: number;
  /** Root mean square speed of all joints, in m/s. */
  readonly speed: number;
  /** Mean of all joints at the end, in world metres. */
  readonly point: IAutoMovieVector3;
}
