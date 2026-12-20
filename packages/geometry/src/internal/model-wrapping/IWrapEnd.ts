import type { IAutoMovieVector3 } from "@automovie/interface";

export interface IWrapEnd {
  readonly point: IAutoMovieVector3;
  readonly entry: number;
  readonly exit: number;
  readonly exterior: boolean;
}
