import type { IDeclarationRows } from "./IDeclarationRows";

/** What the session has to know of one kind of declaration to keep it. */
export interface IDeclarationKind {
  /** The kind among whose ids its own are counted. Omitted, itself. */
  readonly space?: string;

  /**
   * The fields whose rows own what is declared inside them, at any depth of the declaration
   * down to the next one in it.
   */
  readonly rows?: Readonly<Record<string, IDeclarationRows>>;
}
