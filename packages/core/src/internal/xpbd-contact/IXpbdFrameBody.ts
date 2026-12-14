import type { IAutoMovieVector3 } from "@automovie/interface";

/** The motion state a collection reads once per collider. */
export interface IXpbdFrameBody {
  readonly dynamic: boolean;
  readonly center: IAutoMovieVector3;
  readonly velocity: IAutoMovieVector3;
  readonly angularVelocity: IAutoMovieVector3;
}
