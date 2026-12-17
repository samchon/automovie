import type {
  IAutoMovieProductionCheckCapture,
  IAutoMovieProductionCheckMeasurement,
  IAutoMovieProductionCheckValidation,
} from "@automovie/interface";

export interface ICreateProductionCheckInputScopeResult {
  /**
   * Canonical production directory.
   */
  readonly project: () => Promise<string>;
  /**
   * Canonical Git worktree containing the project, when there is one.
   */
  readonly checkout: () => Promise<string | null>;
  /**
   * The normalized input name and its admitted filesystem location.
   */
  readonly verifySources: (
    sources: ReadonlyMap<string, string>,
  ) => Promise<void>;
  readonly identify: (
    check:
      | IAutoMovieProductionCheckMeasurement
      | IAutoMovieProductionCheckValidation
      | IAutoMovieProductionCheckCapture,
    sources?: (file: string | undefined) => ReadonlyMap<string, string>,
  ) => Promise<string>;
}
