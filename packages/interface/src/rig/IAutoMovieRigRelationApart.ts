/**
 * Two groups keep a distance, for example a wheel from its guard, or a boom from
 * what carries it.
 */
export interface IAutoMovieRigRelationApart {
  /** The variant. */
  readonly type: "apart";

  /** Id among the relations of the rig. */
  readonly id: string;

  /**
   * Links or solids of one group.
   *
   * @minItems 1
   */
  readonly a: readonly string[];

  /**
   * Links or solids of the other group.
   *
   * @minItems 1
   */
  readonly b: readonly string[];

  /** Least distance, metres. Negative admits that depth. */
  readonly gap: number;

  /**
   * Metres by which it may be missed and still counts.
   *
   * @exclusiveMinimum 0
   */
  readonly tolerance: number;
}
