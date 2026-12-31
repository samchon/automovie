import type { IAutoMovieWorkObserver } from "../core";
import type { IAutoMovieCompilerFinding, IAutoMovieResult } from "../errors";
import type { AutoMovieCompilerFindingKind } from "./AutoMovieCompilerFindingKind";
import type { IAutoMovieCompilerDependency } from "./IAutoMovieCompilerDependency";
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
  /** Revision read by this entry or pin. Omitted by hosts without session revisions. */
  readonly revision?: number;

  /** Resolve at dispatch, including deferred reads. Absent or undefined outside a measured request. */
  readonly work?: () => IAutoMovieWorkObserver | undefined;

  /**
   * Count work before dispatch in the current request. One unit by default.
   * Omitted without a trial. Counts affect neither answers nor cache identity.
   */
  readonly debit?: (
    resource: "occurrences" | "boundaries" | "dependencies" | "operations",
    count?: number,
  ) => void;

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
   * Capture the current entry generation for deferred work without keeping a
   * snapshot alive. The returned check reports stale after an edit, even an
   * undo, a production change or closure. A pin still reads its own snapshot,
   * but does not exempt a deferred operation from this live entry check.
   * Absent on hosts that manage the lifetime of their own deferred reads.
   */
  captureRevision?(): () => IAutoMovieCompilerFinding<"stale"> | undefined;

  /**
   * Time a named request-scoped stage through the session's observer.
   *
   * Closes the span in `finally` even when `operation` throws.
   */
  observe?<T>(name: string, operation: () => T): T;

  /**
   * Observe every declaration read and compiled query dependency touched while
   * running `operation` against this request view, without re-evaluating
   * cached queries or re-serializing declarations.
   *
   * Nested `trace` calls propagate their observed reads to enclosing `trace`
   * calls. Returns `complete: false, digest: null` when any unversioned custom
   * provider or stale view is observed.
   */
  trace?<Value>(
    operation: (request: IAutoMovieCompilerRequest) => Value,
  ): {
    readonly value: Value;
    readonly dependency: IAutoMovieCompilerDependency;
  };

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
    /**
     * Descend from the selected declaration to the authored input of this use.
     * Omit for the declaration itself. This walk resolves sources, references
     * and values without adding the definition's path to the occurrence path.
     */
    readonly sourcePath?: readonly (string | number)[];
    /** Public occurrence prefix, independent of the definition's source path. */
    readonly segments?: readonly (string | number)[];
    readonly iterations?: readonly number[];
  }
}
