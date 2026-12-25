import type {
  IAutoMovieFilmView,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IFramePlacement {
  readonly type: "frame";
  readonly origin: IAutoMovieRigidTransform;
  readonly parent: IAutoMovieRigidTransform | null;
  readonly aim: {
    readonly track: IAutoMovieVector3;
    readonly up: IAutoMovieVector3 | null;
    readonly point: IAutoMovieVector3;
  } | null;
  readonly group: {
    readonly projection: IAutoMovieFilmView.IProjection;
    readonly points: readonly IAutoMovieVector3[];
  } | null;
}
