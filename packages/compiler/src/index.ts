import type {
  AutoMovieCompilerFindingKind,
  IAutoMovieCompilerResult,
  IAutoMovieDeclaration,
} from "@automovie/interface";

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
  constructor(options?: AutoMovieCompiler.IOptions);

  /** Append one declaration. A duplicate refuses with both locations. */
  add(node: IAutoMovieDeclaration): AutoMovieCompiler.Change;

  /** Replace an existing root in place. A missing target refuses. */
  update(node: IAutoMovieDeclaration): AutoMovieCompiler.Change;

  /** Remove exactly this root. A missing target refuses. */
  remove(type: IAutoMovieDeclaration["type"], id: string): AutoMovieCompiler.Change;

  /** Commit disjoint changes together. Omitted roots remain in place. */
  edit(change: AutoMovieCompiler.IEdit): AutoMovieCompiler.Change;

  /** Submit the entire ordered forest. Omitted roots disappear. Empty clears it. */
  replace(nodes: readonly IAutoMovieDeclaration[]): AutoMovieCompiler.Change;

  /** Open another module in this database without changing the current view. */
  open(entry: string): this;

  /** Retain this source across edits. Release after multi-request work. */
  pin(): AutoMovieCompiler.IPin<this>;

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

  /** False means the accepted forest was unchanged and no revision advanced. */
  type Change = IAutoMovieCompilerResult<boolean, AutoMovieCompilerFindingKind>;

  /** A read-only view of the same families. Released views refuse new requests. */
  type IPin<Compiler extends AutoMovieCompiler> = Omit<Compiler, keyof AutoMovieCompiler> & {
    release(): void;
  };

  /** Duplicate or conflicting targets refuse. Omitted or empty lists do nothing. */
  interface IEdit {
    /** New roots in insertion order. Declared and supplied models share an id space. */
    readonly add?: readonly IAutoMovieDeclaration[];
    /** Existing roots retain their positions. */
    readonly update?: readonly IAutoMovieDeclaration[];
    readonly remove?: readonly Pick<IAutoMovieDeclaration, "type" | "id">[];
  }
}
