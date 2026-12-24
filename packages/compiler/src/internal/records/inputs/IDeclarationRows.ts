/** Named rows in a field of a declaration. */
export interface IDeclarationRows {
  /** The type under which a row stands in a scope. Omitted, each row states its own. */
  readonly type?: string;

  /** A name that two fields of a declaration give when no row of one may have an id of the other. */
  readonly ids?: string;

  /**
   * The field in which a row states for which `option` on an `axis` it stands, or a list of
   * them that all have to be chosen. Rows of different options of one axis never stand
   * together and may share an id.
   */
  readonly choice?: string;
}
