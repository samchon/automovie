import type { IAutoMovieProductionCheck } from "@automovie/interface";

import { importProductionModule } from "../internal/production/imports/importProductionModule";
import { loadProductionDependency } from "../internal/production/imports/loadProductionDependency";
import { readProductionRevision } from "../internal/production/readProductionRevision";

/** Public production operations for Node. */
export namespace AutoMovieHostProduction {
  /**
   * Load an authored module with the production's resolution rules.
   *
   * @param signal Stops waiting for the module, whose own code still runs on.
   */
  export function importModule<T>(
    root: string,
    entry: string,
    signal?: AbortSignal,
  ): Promise<T> {
    return importProductionModule<T>(root, entry, undefined, signal);
  }

  /** The admitted checks and the source identities used to track them. */
  export interface IChecks {
    readonly targets: readonly IAutoMovieProductionCheck<ICheckDefinition>[];
    readonly sources: (file: string | undefined) => ReadonlyMap<string, string>;

    /** The check kinds the module exports as `kinds`, beyond the built-in. */
    readonly kinds: readonly ICheckKind[];
  }

  /** What every check declares: its kind by name and its shared fields. */
  export type ICheckDefinition = IAutoMovieProductionCheck.IDefinition;

  /** The answer of a kind about one check. */
  export type ICheckOutcome = Pick<
    IAutoMovieProductionCheck.IResult,
    "state" | "message" | "evidence" | "validation"
  >;

  /**
   * One kind of check. It reads evidence that something else left, runs the
   * check itself, or both.
   *
   * A production types its targets as `IAutoMovieProductionCheck<Check>` with
   * the checks of its kinds and exports the kinds beside them.
   */
  export interface ICheckKind<
    Check extends ICheckDefinition = ICheckDefinition,
  > {
    /** The name that a check gives as its `kind`. */
    readonly kind: string;

    /** How to run the check; absent when only existing evidence is judged. */
    readonly run?: ICheckRunner<Check>;

    /**
     * Judge existing evidence. With `run` it replaces the reading of the
     * receipt, which it then gets, or null when no run was kept.
     */
    read?(
      check: Check,
      context: ICheckContext,
      receipt: ICheckReceipt | null,
    ): Promise<ICheckOutcome>;
  }

  /** How a kind runs a check and when a kept result is still current. */
  export interface ICheckRunner<
    Check extends ICheckDefinition = ICheckDefinition,
  > {
    /** Raised when results kept in an earlier form can no longer be read. */
    readonly format: number;

    /** The words of the messages about a run. */
    readonly text: {
      /** What a run is called, such as `measurement`. */
      readonly operation: string;

      /** The kept result no longer answers the check. */
      readonly stale: string;

      /** The inputs changed before the run ended. */
      readonly changed: string;
    };

    /** Whether this check can run; every check can when absent. */
    admits?(check: Check): boolean;

    /** A defect in the declaration alone, before reading inputs or keeping a result. */
    criterion?(check: Check): ICheckOutcome | null;

    /** The named digests, besides the check itself, that decide the result. */
    inputs(
      check: Check,
      context: ICheckContext,
    ): Promise<readonly (readonly [name: string, sha256: string])[]>;

    /** Run the check. An error thrown here is a failed check. */
    execute(check: Check, context: ICheckContext): Promise<ICheckRun>;

    /** Judge a kept observation again; the kept outcome counts when absent. */
    judge?(check: Check, observation: unknown): ICheckOutcome;
  }

  /** What one run gives. */
  export interface ICheckRun {
    readonly outcome: ICheckOutcome;

    /** A JSON value kept with the outcome for `judge` or `read`. */
    readonly observation?: unknown;

    /** False when the run ended without a result to keep. */
    readonly retained?: boolean;
  }

  /** The kept result of the last run. */
  export interface ICheckReceipt {
    readonly outcome: ICheckOutcome;
    readonly observation?: unknown;

    /** Whether the check, its inputs and the format are those of the run. */
    isCurrent(): Promise<boolean>;
  }

  /** What a kind may use of the host. */
  export interface ICheckContext {
    /** Absolute production directory. */
    readonly root: string;
    readonly env: IRunCheckInput["env"];
    readonly capture?: IRunCheckInput["capture"];

    /** Aborts with the run. What a kind still does then is not kept. */
    readonly signal?: AbortSignal;

    /** SHA-256 of a file, read once while the file stays the same. */
    hashFile(file: string): Promise<string>;

    /**
     * SHA-256 of the named files of the production or its Git checkout. With
     * `module` also of every local module that its `source` loaded, or that
     * the check module loaded when it names none.
     *
     * @throws When nothing is named or a file lies outside.
     */
    hashInputs(
      names: readonly string[],
      module?: { readonly source: string | undefined },
    ): Promise<readonly (readonly [name: string, sha256: string])[]>;

    /** Digest of the AutoMovie packages that the production has installed. */
    readSdkIdentity(): Promise<string>;

    /** Whether this is the commit of the production's own clean checkout. */
    isCheckoutRevision(revision: unknown): Promise<boolean>;
  }

  /** Read an authored check module without running its targets. */
  export async function loadChecks(root: string, file: string): Promise<IChecks> {
    const { loadProductionCheckModule } = await import(
      "../internal/production/imports/loadProductionCheckModule"
    );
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
    readonly targets: readonly IAutoMovieProductionCheck<ICheckDefinition>[];

    /** Check kinds of this production beyond the built-in ones. */
    readonly kinds?: readonly ICheckKind[];

    /** Explicit workload and optional gate. */
    readonly options: IRunCheckOptions;

    /** Resolve the source hashes used to identify a measurement input. */
    readonly measurementSources?: (
      file: string | undefined,
    ) => ReadonlyMap<string, string>;

    /** Ends the run. The interrupted check writes no receipt. */
    readonly signal?: AbortSignal;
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
    const { runProductionCheck } = await import(
      "../internal/production/check/runProductionCheck"
    );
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
