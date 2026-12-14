import type { IAutoMovieBoundaryFace } from "@automovie/interface";

export interface IValidateBuiltEnvironmentBoundaries {
  ids: Set<string>;
  faces: Map<string, IAutoMovieBoundaryFace>;
}
