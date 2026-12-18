/**
 * An oval section, by its two semi-axes or by its girth. State `across` and
 * `along`, or `perimeter` and `ratio`.
 */
export interface IAutoMovieModelOvalSection {
  /**
   * Semi-axis toward the model's lateral X, metres.
   *
   * @exclusiveMinimum 0
   */
  across?: number;

  /**
   * Semi-axis square to the length and to `across`, metres.
   *
   * @exclusiveMinimum 0
   */
  along?: number;

  /**
   * Length once round the section, metres, as a tape measures a girth.
   *
   * @exclusiveMinimum 0
   */
  perimeter?: number;

  /**
   * `across` divided by `along`.
   *
   * @exclusiveMinimum 0
   */
  ratio?: number;
}
