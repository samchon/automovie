import type { IAutoMovieStagingScalar } from "../term/IAutoMovieStagingScalar";

/** A stated force. */
export interface IAutoMovieStagingLoadForce {
  /** The variant. */
  readonly type: "force";

  /** Newtons with which the surfaces press on each other along the normal. */
  readonly normal: IAutoMovieStagingScalar;
}
