/** The whole surface of a site lies on that of another one. */
export interface IAutoMovieRigRelationCovered {
  /** The variant. */
  readonly type: "covered";

  /** Id among the relations of the rig. */
  readonly id: string;

  /** The site whose surface lies on the other. */
  readonly of: string;

  /** The site that bears it. */
  readonly on: string;

  /**
   * Metres by which it may be missed and still counts.
   *
   * @exclusiveMinimum 0
   */
  readonly tolerance: number;
}
