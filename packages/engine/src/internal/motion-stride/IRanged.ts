import type { IAutoMovieVector3 } from "@automovie/interface";

/** The nominal mount after range fitting and the optional exact site check. */
export interface IRanged {
  mount: IAutoMovieVector3;
  contains?: (point: IAutoMovieVector3) => boolean;
}
