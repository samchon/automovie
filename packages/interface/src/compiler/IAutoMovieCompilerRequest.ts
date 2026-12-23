import type { IAutoMovieCompilerFinding, IAutoMovieResult } from "../errors";
import type { AutoMovieCompilerFindingKind } from "./AutoMovieCompilerFindingKind";
import type { IAutoMovieCompilerEnvironment } from "./IAutoMovieCompilerEnvironment";
import type { IAutoMovieCompilerLocation } from "./IAutoMovieCompilerLocation";
import type { IAutoMovieCompilerModel } from "./IAutoMovieCompilerModel";
import type { IAutoMovieCompilerMotion } from "./IAutoMovieCompilerMotion";
import type { IAutoMovieCompilerQueryContext } from "./IAutoMovieCompilerQueryContext";
import type { IAutoMovieCompilerRegistry } from "./IAutoMovieCompilerRegistry";
import type { IAutoMovieCompilerSelection } from "./IAutoMovieCompilerSelection";
import type { IAutoMovieCompilerStaging } from "./IAutoMovieCompilerStaging";
import type { IAutoMovieDeclaration } from "./IAutoMovieDeclaration";

/**
 * Bind family operations to one entry or pinned snapshot.
 *
 * Resolve lower families on demand outside tracked calls. Only registered
 * queries may share intermediate values and record dependencies.
 */
export interface IAutoMovieCompilerRequest {
  readonly model: IAutoMovieCompilerModel;
  readonly environment: IAutoMovieCompilerEnvironment;
  readonly motion: IAutoMovieCompilerMotion;
  readonly staging: IAutoMovieCompilerStaging;

  /**
   * Keep an inline owner visible across nested family requests.
   *
   * The derived binding shadows a same-named declaration for this use only.
   * Its reads report admission errors without changing the enclosing entry.
   */
  with(local: IAutoMovieDeclaration): IAutoMovieCompilerRequest;

  /**
   * Time a named request-scoped stage through the session's observer.
   *
   * Closes the span in `finally` even when `operation` throws.
   */
  observe?<T>(name: string, operation: () => T): T;

  /**
   * Read one revision and report each finding at the current use.
   *
   * The context expires on return. Build reader views over the returned
   * tables outside the operation. A released pin refuses before evaluation.
   */
  run<Value, Kind extends string, Fallback = null>(
    site: IAutoMovieCompilerRequest.ISite,
    operation: (
      context: IAutoMovieCompilerQueryContext,
    ) => IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<Kind>, Fallback>,
  ): IAutoMovieResult<
    Value,
    IAutoMovieCompilerFinding<Kind | AutoMovieCompilerFindingKind | "stale">,
    Fallback | null
  >;
}

export namespace IAutoMovieCompilerRequest {
  /** Resolve a selected declaration in the enclosing or supplied inline scope. */
  export interface ISite {
    readonly local?: IAutoMovieDeclaration;
    readonly selection?: IAutoMovieCompilerSelection<IAutoMovieDeclaration["type"]>;
    /** Omit each enclosing chain when the request starts at the selected root. */
    readonly sources?: readonly IAutoMovieCompilerLocation[];
    readonly segments?: readonly (string | number)[];
    readonly iterations?: readonly number[];
  }
}
