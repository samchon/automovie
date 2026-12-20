import type {
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

export type MaterialProjection = (
  sample: Reader.ISample, instant: Reader.IInstant, id: string, site?: string,
) => Frame | { point: Vector; normal: Vector } | null;
