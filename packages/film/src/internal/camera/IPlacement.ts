import type { IAutoMovieFilmView, IAutoMovieRigidTransform, IAutoMovieShotSingle, IAutoMovieVector3 } from "@automovie/interface";

export interface IPlacement {
  readonly origin: IAutoMovieRigidTransform;
  readonly parent: IAutoMovieRigidTransform | null;
  readonly aim: {
    readonly track: IAutoMovieVector3;
    readonly up: IAutoMovieVector3 | null;
    readonly point: IAutoMovieVector3;
  } | null;
  readonly group: {
    readonly single?: Pick<IAutoMovieShotSingle, "point" | "bearing" | "top" | "bottom">;
    readonly projection: IAutoMovieFilmView.IProjection;
    readonly points: readonly IAutoMovieVector3[];
  } | null;
}
