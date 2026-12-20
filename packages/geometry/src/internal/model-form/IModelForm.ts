import type {
  IAutoMovieCompiledModel, IAutoMovieGeometry, IAutoMoviePhysicalShape,
  IAutoMovieQuaternion, IAutoMovieTransform, IAutoMovieVector3,
} from "@automovie/interface";

/** One form in element space, before any occurrence is named or placed. */
export interface IModelForm {
  readonly geometry: IAutoMovieGeometry;
  readonly frame: IAutoMovieTransform;
  readonly cell?: IAutoMovieCompiledModel.ICell;
  readonly solid?: IAutoMoviePhysicalShape;
  readonly loose?: boolean;
  readonly volume: number;
  readonly centroid: IAutoMovieVector3;
  readonly unit: IAutoMovieVector3;
  readonly inertiaRotation: IAutoMovieQuaternion;
}
