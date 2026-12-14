import {
  IAutoMovieBuildingUnit,
  IAutoMovieBuiltSpace,
  IAutoMovieCompiledInstanceSet,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieSubjectArtifact,
  IAutoMovieSubjectDescription,
} from "@automovie/interface";

import type { IModelUsage } from "./IModelUsage";

/*
 * One revision indexed once for every comparison of a diff.
 */
export interface IRevision {
  artifact: IAutoMovieSubjectArtifact;
  inventory: Map<string, IAutoMovieSubjectDescription>;
  models: Map<string, IAutoMovieModel>;
  partOf: (modelId: string, address: string) => IAutoMovieModelPart | undefined;
  sets: Map<string, IAutoMovieCompiledInstanceSet>;
  records: Map<string, IAutoMovieBuildingUnit | IAutoMovieBuiltSpace>;
  usage: Map<string, IModelUsage> | null;
}
