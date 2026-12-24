/** What a joint or a loop bears before it comes apart. An absent member never parts it. */
export interface IAutoMovieRigBreaking {
  /**
   * Greatest force between both sides, newtons.
   *
   * @exclusiveMinimum 0
   */
  readonly force?: number;

  /**
   * Greatest moment between both sides, newton metres.
   *
   * @exclusiveMinimum 0
   */
  readonly moment?: number;
}
