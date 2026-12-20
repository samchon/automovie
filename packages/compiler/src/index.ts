import type {
  AutoMovieCompilerFindingKind,
  IAutoMovieCompilerResult,
  IAutoMovieDeclaration,
} from "@automovie/interface";

/** One database per host. Loading this entry installs no family implementations. */
export declare class AutoMovieCompiler {
  constructor(options?: AutoMovieCompiler.IOptions);

  /** Reopening a module addresses its current forest. A new entry starts empty. */
  open(entry: string): AutoMovieCompiler.IEntry;

  /** Release database storage. Already prepared readers retain their data. */
  close(): void;
}

export declare namespace AutoMovieCompiler {
  /** Omit options for ordinary in-memory use. */
  interface IOptions {
    /**
     * Retained memo capacity in bytes. Zero disables retention across requests.
     *
     * @minimum 0
     * @multipleOf 1
     */
    readonly capacity?: number;
    /** Observe work independently of authored events. Omit for no telemetry. */
    readonly observe?: (event: IExecution) => void;
  }

  interface IExecution {
    readonly type: "execute" | "reuse" | "verify" | "evict" | "service";
    readonly name: string;
    readonly entry: string;
  }

  /**
   * A live entry. A family call reads its last accepted forest at call start.
   * Admission copies mutable data. Duplicate identities or conflicting edits
   * refuse the whole change. An unchanged forest advances no revision.
   * A valid deletion may leave a reference unresolved until the next edit.
   * Only reads requiring it refuse, including cached misses after deletion.
   */
  interface IEntry {
    readonly entry: string;
    /** Replace in order. Omitted roots disappear. An empty list clears the entry. */
    replace(nodes: readonly IAutoMovieDeclaration[]): IAutoMovieCompilerResult<void, AutoMovieCompilerFindingKind>;
    /** Update only named roots, preserving the order of untouched siblings. */
    edit(change: IEdit): IAutoMovieCompilerResult<void, AutoMovieCompilerFindingKind>;
    /** Retain the current forest across edits, including for branch comparison. */
    pin(): IPin;
  }

  /** An immutable source for multi-request work. Release after use or cancellation. */
  interface IPin {
    readonly entry: string;
    /** Subsequent requests on this pin refuse. Prepared readers remain usable. */
    release(): void;
  }

  /** All operations in a change commit together. Empty lists have no effect. */
  interface IEdit {
    /** Replace existing roots in place and append new roots in the given order. */
    readonly put?: readonly IAutoMovieDeclaration[];
    /** Missing ids have no effect. A shared and a declared model occupy one model id. */
    readonly remove?: readonly Pick<IAutoMovieDeclaration, "type" | "id">[];
  }
}
