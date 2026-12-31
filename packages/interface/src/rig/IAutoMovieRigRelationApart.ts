/**
 * Two groups keep a distance, or distinct copies of one repeated use keep a
 * distance from one another when that repeated use appears in both {@link a}
 * and {@link b}.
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
   * Permitted shortfall in metres. Omit to use the compiler's placement accuracy.
   *
   * @exclusiveMinimum 0
   */
  readonly tolerance?: number;
}
