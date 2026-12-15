import { importProductionModule } from "../internal/production/imports/importProductionModule";
import { loadProductionCheckModule } from "../internal/production/imports/loadProductionCheckModule";
import type { IAutoMovieProductionCheck } from "@automovie/interface";

import { runProductionCheck } from "../internal/production/check/runProductionCheck";
import { loadProductionDependency } from "../internal/production/imports/loadProductionDependency";
import { readProductionRevision } from "../internal/production/readProductionRevision";

/** Public production operations for Node. */
export namespace AutoMovieHostProduction {
  /** Load an authored module with the production's resolution rules. */
  export function importModule<T>(root: string, entry: string): Promise<T> {
    return importProductionModule<T>(root, entry);
  }

  /** The admitted checks and the source identities used to track them. */
  export interface IChecks {
    readonly targets: readonly IAutoMovieProductionCheck[];
    readonly sources: (file: string | undefined) => ReadonlyMap<string, string>;
  }

  /** Read an authored check module without running its targets. */
  export function loadChecks(root: string, file: string): Promise<IChecks> {
    return loadProductionCheckModule(root, file);
  }

  /** Input admitted by the production-check operation. */
  export interface IRunCheckInput {
    /** Absolute production directory, resolving inputs and owned observations. */
    readonly root: string;

    /** The installed capture host's environment. */
    readonly env: Readonly<Record<string, string | undefined>>;

    /** Adapter for authored capture arguments. */
    readonly capture?: (input: {
      root: string;
      env: Readonly<Record<string, string | undefined>>;
      args: readonly string[];
      expectedRecord: string;
      recorded: (file: string, text: string) => void;
    }) => Promise<unknown>;

    /** Subjects defined by this production. */
    readonly targets: readonly IAutoMovieProductionCheck[];

    /** Explicit workload and optional gate. */
    readonly options: IRunCheckOptions;

    /** Resolve the source hashes used to identify a measurement input. */
    readonly measurementSources?: (
      file: string | undefined,
    ) => ReadonlyMap<string, string>;
  }

  /** The command's target selection, check filter, gate and run mode. */
  export interface IRunCheckOptions {
    /**
     * Target IDs to evaluate, in this order; empty selects the only defined
     * target and refuses when there are several.
     */
    subjects: string[];

    /**
     * Check IDs to evaluate, each of which must exist in a selected target;
     * empty selects every check.
     */
    only: string[];

    /**
     * The verification stage whose named requirements every selected target
     * must define and the report includes even outside `only`; null for no
     * gate.
     */
    require: string | null;

    /**
     * Whether to execute the chosen enabled checks; otherwise only their status
     * is read.
     */
    run: boolean;
  }

  /**
   * Record the Git commit with `+changes` for a dirty tree, or `unrecorded` if
   * Git is unavailable.
   */
  export function readRevision(root: string): string {
    return readProductionRevision(root);
  }

  /**
   * Evaluate selected targets using records and actual bytes.
   *
   * An explicit run executes chosen enabled checks and writes receipts for
   * completed measurements or captures. A required stage reports missing work
   * even when filtered out.
   *
   * @param props Production root, admitted command selection and editable
   *   targets.
   * @returns Current results and whether the requested stage is blocked.
   * @throws On invalid target IDs, check IDs or scope.
   */
  export async function runCheck(
    props: AutoMovieHostProduction.IRunCheckInput,
  ): Promise<IAutoMovieProductionCheck.IReport> {
    return runProductionCheck(props);
  }

  /**
   * Load an optional peer using resolution from the production at `root`.
   *
   * @param root The production's folder.
   * @param id The package to load.
   * @returns The package exports typed by T.
   */
  export function loadModule<T = unknown>(root: string, id: string): T {
    return loadProductionDependency<T>(root, id);
  }
}
