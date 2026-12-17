import type {
  AutoMovieExportFeature,
  IAutoMovieExportOptions,
} from "@automovie/interface";

/** Request-scoped budgets and grants shared by admission and preparation. */
export interface IExportPolicy {
  readonly budgets: ReadonlyMap<AutoMovieExportFeature, readonly IAutoMovieExportOptions.IBudget[]>;
  readonly grants: ReadonlyMap<string, IAutoMovieExportOptions.IGrant>;
}
