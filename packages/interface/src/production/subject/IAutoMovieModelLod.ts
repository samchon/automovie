/**
 * One level of detail of a population's members.
 *
 * A formation, an instance set or an instance prototype declares any number of
 * levels, finest first. The picture shows the first level that a member is large
 * enough for. Compilation binds each level to its model group's digest without
 * materializing models; ordinary scene nodes keep their selected model.
 */
export interface IAutoMovieModelLod {
  /** Name of the level, unique within its list. */
  tier: string;

  /**
   * The smallest diameter, in pixels of the output picture, that a member must
   * project to for this level; 0 on the last.
   *
   * @minimum 0
   */
  minimumPixels: number;

  /**
   * Share of `minimumPixels` by which a member must pass it before the level
   * changes, so that a camera that trembles at the boundary does not switch
   * back and forth. Not read where `minimumPixels` is 0.
   *
   * @minimum 0
   * @exclusiveMaximum 1
   */
  deadband: number;

  /**
   * Id of the model group drawn at this level; naming the population's own base
   * group is allowed.
   */
  model: string;
}
