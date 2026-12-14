import type {
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IDerivePhysicalProfileValue {
  mass: number;
  center: IAutoMovieVector3;
  extent: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
  shape: IAutoMoviePhysicalShape;
}
