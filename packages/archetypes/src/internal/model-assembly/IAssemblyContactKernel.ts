import type { AutoMovieCorePhysics } from "@automovie/core";
import type { IAutoMovieGeometry } from "@automovie/interface";

/** Pose-independent shape data. Mesh inputs borrow an immutable admitted cell. */
export interface IAssemblyContactKernel {
  readonly geometry: IAutoMovieGeometry;
  readonly contact: ReturnType<typeof AutoMovieCorePhysics.prepareShapeContact>;
  readonly feature: ReturnType<typeof AutoMovieCorePhysics.preparePhysicalShapeContactFeature>;
}
