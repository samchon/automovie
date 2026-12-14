import type { IAutoMovieVector3 } from "@automovie/interface";

/** Tangential velocity lost at contact and the ball's outgoing spin. */
export interface IProjectileTangentResponse {
  readonly loss: IAutoMovieVector3;
  readonly spin: IAutoMovieVector3 | undefined;
}
