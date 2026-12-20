import type {
  AutoMovieCompilerFindingKind,
  IAutoMovieCompilerResult,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerScope,
  IAutoMovieDeclaration,
  IAutoMovieEnvironmentQueries,
  IAutoMovieModelQueries,
} from "@automovie/interface";

import type { IAutoMovieCompilerEdit } from "./IAutoMovieCompilerEdit";
import type { IAutoMovieCompilerStorage } from "./IAutoMovieCompilerStorage";
import type { IAutoMovieCompilerFilm } from "./film";
import type { IDatabase } from "./internal/database/IDatabase";
import type { IAutoMovieCompilerMotion } from "./motion";

/**
 * One database per host, initially addressing an empty anonymous module.
 *
 * All edits stage owned copies of mutable values. Check identities and field
 * constraints before committing one batch. On refusal the forest and all
 * earlier readers stay intact. A valid deletion can leave a reference missing.
 * Only reads needing it refuse. Reintroducing the id invalidates that miss.
 * See OpenUSD ab07024aeea8, pxr/usd/sdf/layer.cpp lines 2488–2508 and
 * 4140–4174 for preflight and fine-grained replacement.
 */
export declare class AutoMovieCompiler {
  private readonly database: IDatabase;

  constructor(options?: AutoMovieCompiler.IOptions);

  /** Each family installs its queries on first access in this database. */
  get model(): IAutoMovieModelQueries;
  get environment(): IAutoMovieEnvironmentQueries;
  get motion(): IAutoMovieCompilerMotion;
  get film(): IAutoMovieCompilerFilm;

  /** Append one declaration. A duplicate refuses with both locations. */
  add(node: IAutoMovieDeclaration): AutoMovieCompiler.Change;

  /** Replace an existing root in place. A missing target refuses. */
  update(node: IAutoMovieDeclaration): AutoMovieCompiler.Change;

  /** Remove exactly this root. A missing target refuses. */
  remove(type: IAutoMovieDeclaration["type"], id: string): AutoMovieCompiler.Change;

  /** Commit disjoint changes together. Omitted roots remain in place. */
  edit(change: IAutoMovieCompilerEdit): AutoMovieCompiler.Change;

  /** Submit the entire ordered forest. Omitted roots disappear. Empty clears it. */
  replace(nodes: readonly IAutoMovieDeclaration[]): AutoMovieCompiler.Change;

  /** Open another module in this database without changing the current view. */
  open(entry: string): this;

  /** Retain this source across edits. Release after multi-request work. */
  pin(): AutoMovieCompiler.IPin;

  /**
   * Require an identity provider for persistence. Read it at entry and again
   * at adoption. Warm a retained skin or performance from storage. Rebuild an
   * absent or corrupt private object. Storage never changes the active entry.
   * After all I/O, compare both bundle digests, runtime, session and pinned
   * source and adopt in one synchronous turn without invoking user code
   * between the final check and adoption. Closing or editing during the wait
   * returns stale. User-authored take files always go through film admission.
   */
  archive(
    target: AutoMovieCompiler.IArchive,
    storage: IAutoMovieCompilerStorage,
  ): Promise<IAutoMovieCompilerResult<AutoMovieCompiler.IAdoption, AutoMovieCompilerFindingKind | "stale" | "storage">>;

  /** Release database storage. Already prepared readers retain their data. */
  close(): void;
}

export declare namespace AutoMovieCompiler {
  interface IAdoption {
    readonly type: "restored" | "rebuilt";
    /** Immutable address of the verified bytes adopted by this entry. */
    readonly address: string;
    readonly size: number;
  }

  interface IArchive extends IAutoMovieCompilerScope {
    readonly type: "skin" | "performance";
    readonly id: string;
  }

  /** Omit options for ordinary in-memory use. */
  interface IOptions {
    /**
     * Retained memo capacity in bytes. Zero disables retention across requests.
     *
     * @minimum 0
     * @multipleOf 1
     */
    readonly capacity?: number;
    /**
     * Hosts supporting live reload supply the currently loaded bundle identity.
     * On change, retire bindings and memo eligibility before the next edit,
     * pin or read. Old pins refuse. Existing readers keep their owned data.
     * Omission means the loaded SDK is fixed for this instance's lifetime.
     */
    readonly identity?: (entry: string) => IAutoMovieCompilerStorage.IIdentity;
    /** Observe work independently of authored events. Omit for no telemetry. */
    readonly observe?: (event: IExecution) => void;
  }

  interface IExecution {
    readonly type: "execute" | "reuse" | "verify" | "evict" | "service";
    readonly name: string;
    readonly entry: string;
    /** Only placement-sensitive operations have an occurrence. */
    readonly occurrence?: IAutoMovieCompilerRegistry.IOccurrence;
    /** Accepted edit count within this entry, for comparing work traces. */
    readonly revision: number;
  }

  /** False means the accepted forest was unchanged and no revision advanced. */
  type Change = IAutoMovieCompilerResult<boolean, AutoMovieCompilerFindingKind>;

  /**
   * A read-only view of the same families. Released views refuse new requests
   * with a stale finding. Previously prepared readers retain their own data.
   */
  interface IPin extends Pick<AutoMovieCompiler, "model" | "environment" | "motion" | "film"> {
    release(): void;
  }
}
