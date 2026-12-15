import type { IAutoMovieProductionCheck } from "@automovie/interface";

export interface ILoadProductionCheckModuleResult {
  readonly targets: readonly IAutoMovieProductionCheck[];
  readonly sources: (file: string | undefined) => ReadonlyMap<string, string>;
}
