import type { ModelFormCache } from "../model-compiler/ModelFormCache";
import type { ModelTable } from "../model-compiler/ModelTable";
import type { IEnvironmentDrafted } from "./IEnvironmentDrafted";
import type { IEnvironmentRun } from "./IEnvironmentRun";

/** What one compilation computed, for the next one to take where nothing changed. */
export interface IEnvironmentMemory {
  /** The environment's id and seed that the runs were made under, if any. */
  scope: IEnvironmentMemory.IScope | null;

  /**
   * The drafts under their contents, a supplied model compared by identity
   * ({@link holdSuppliedEnvironmentModel}).
   */
  drafts: ModelTable<IEnvironmentDrafted>;

  /** Results by their key. */
  runs: Map<string, IEnvironmentRun>;

  /** The forms of model parts, shared by every model the compiler compiles. */
  readonly forms: ModelFormCache;
}
export namespace IEnvironmentMemory {
  /** What every run is made under. */
  export interface IScope {
    /** The environment's id. */
    readonly id: string;

    /** Its seed. */
    readonly seed: string;
  }
}
