/** A result that a step reads. */
export interface IEnvironmentNeed {
  /** The key of the result, from `keyEnvironmentResult`. */
  readonly id: string;

  /**
   * Where the content names it, such as `paths.road.from`, which the finding on an
   * unknown or a circular reference carries.
   */
  readonly path: string;
}
