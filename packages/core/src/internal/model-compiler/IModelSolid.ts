import type {
  IAutoMovieCompiledModel,
  IAutoMovieGeometry,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** One convex solid of a part, measured in its own frame. */
export interface IModelSolid {
  /** What is drawn. */
  readonly geometry: IAutoMovieGeometry;

  /** The cell, unless the solid is a primitive. */
  readonly cell: IAutoMovieCompiledModel.ICell | null;

  /** The solid's frame in the part's. */
  readonly local: IAutoMovieRigidTransform;

  /** Volume, cubic metres. */
  readonly volume: number;

  /** Centre of volume, metres. */
  readonly centroid: IAutoMovieVector3;

  /** Principal central moments per unit mass, square metres. */
  readonly unit: IAutoMovieVector3;

  /** Rotation from the principal axes to the solid's frame. */
  readonly inertiaRotation: IAutoMovieQuaternion;
}
