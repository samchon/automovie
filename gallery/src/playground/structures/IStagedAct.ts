/** One act of a composition as it stands in the staging. */
export interface IStagedAct {
  /** The builder that stated it, as an author calls it. */
  readonly name: string;

  /**
   * Ids from outside to inside that lead to its group.
   *
   * @minItems 1
   */
  readonly path: readonly string[];

  /** The bodies that act in it. */
  readonly bodies: readonly string[];
}
