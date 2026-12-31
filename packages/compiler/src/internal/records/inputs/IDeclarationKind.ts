import type { IDeclarationRows } from "./IDeclarationRows";

/** What the session has to know of one kind of declaration to keep it. */
export interface IDeclarationKind {
  /** The kind among whose ids its own are counted. Omitted, itself. */
  readonly space?: string;

  /**
   * Salsa durability tier of this declaration kind: `2` for static assets,
   * `1` for environments, `0` for volatile declarations. Omitted, `0`.
   */
  readonly durability?: 0 | 1 | 2;

  /** Dictionary fields whose findings follow authored key order, even on a reused answer. */
  readonly diagnosticOrder?: readonly string[];

  /**
   * The fields with named rows. Each row owns what is declared inside it. `null` says that
   * the rows of a field own nothing, and that whoever reads the declaration tells their
   * repeated ids.
   */
  readonly rows?: Readonly<Record<string, IDeclarationRows | null>>;
}
