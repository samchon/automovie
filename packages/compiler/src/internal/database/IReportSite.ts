import type { IAutoMovieCompilerLocation, IAutoMovieDeclaration } from "@automovie/interface";

/** One use of a shared value, retained only for the duration of a request. */
export interface IReportSite {
  /** Snapshot this call's unregistered root, including children and use sites. */
  readonly local?: IAutoMovieDeclaration;
  /** Current enclosing uses, never included in a semantic content key. */
  readonly sources: readonly IAutoMovieCompilerLocation[];
  /** Numeric indices and literal property names stay distinct. */
  readonly segments: readonly (string | number)[];
  readonly iterations: readonly number[];
}
