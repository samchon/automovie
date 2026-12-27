import type { ISourceNode } from "./ISourceNode";

/** One parsed source file of the package. */
export interface ISourceModule {
  /** Path from the package root, with forward slashes. */
  readonly path: string;

  /** The file as written. */
  readonly text: string;

  /** Top-level statements in order. */
  readonly body: readonly ISourceNode[];

  /** Top-level declarations by name, exported or not. */
  readonly declarations: ReadonlyMap<string, ISourceNode>;

  /** What each imported name stands for. */
  readonly imports: ReadonlyMap<string, ISourceModule.IImport>;
}

export namespace ISourceModule {
  /** One imported name. */
  export interface IImport {
    /** Path of the imported file, or `null` outside the package. */
    readonly path: string | null;

    /** Name in the imported file, or `null` for the whole module. */
    readonly name: string | null;

    /** Whether only its type is imported. */
    readonly typeOnly: boolean;
  }
}
