import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

export interface ILaneSample {
  readonly point: Vector;
  readonly tangent: Vector;
  readonly curvature: Vector;
  readonly rotation: IAutoMovieQuaternion;
  readonly distance: number;
}
