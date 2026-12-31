import type { IRowChoice } from "./IRowChoice";

/** Named rows in a field of a declaration, or of a row. */
export interface IDeclarationRows {
  /** Field that names each owner in this list. Omitted, the field is `id`. */
  readonly nameField?: string;

  /** A dictionary whose literal keys supply the names of the enclosed owners. */
  readonly keyed?: { readonly type: string; readonly fields: IDeclarationRows };

  /**
   * The type under which a row stands in a scope. A list names the tags of which each row
   * states one. Omitted, each row states its own.
   */
  readonly type?: string | readonly string[];

  /** A name that two fields of a declaration give when no row of one may have an id of the other. */
  readonly ids?: string;

  /**
   * How a row states when it stands. Rows that never stand together may share an id.
   * Omitted, every row always stands.
   */
  readonly choice?: IRowChoice;

  /**
   * The fields of a row that hold named rows themselves. Where the field holds one record
   * and no list, that record is no owner, and these are its fields.
   */
  readonly rows?: Readonly<Record<string, IDeclarationRows | null>>;
}
