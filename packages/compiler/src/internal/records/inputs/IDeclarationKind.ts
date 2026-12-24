import type { IDeclarationRows } from "./IDeclarationRows";

/** What the session has to know of one kind of declaration to keep it. */
export interface IDeclarationKind {
  /** The kind among whose ids its own are counted. Omitted, itself. */
  readonly space?: string;

  /**
   * The fields with named rows. Each row owns what is declared inside it. `null` says that
   * the rows of a field own nothing, and that whoever reads the declaration tells their
   * repeated ids.
   */
  readonly rows?: Readonly<Record<string, IDeclarationRows | null>>;
}
