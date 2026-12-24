/** A group stays inside the solids of another one. */
export interface IAutoMovieRigRelationInside {
  /** The variant. */
  readonly type: "inside";

  /** Id among the relations of the rig. */
  readonly id: string;

  /**
   * Links or solids that stay inside.
   *
   * @minItems 1
   */
  readonly group: readonly string[];

  /**
   * Closed solids, or links with such solids, that bound the room.
   *
   * @minItems 1
   */
  readonly volume: readonly string[];

  /** Least distance from the surface of the group to the wall, metres. */
  readonly gap: number;

  /**
   * Metres by which it may be missed and still counts.
   *
   * @exclusiveMinimum 0
   */
  readonly tolerance: number;
}
