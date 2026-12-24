/** The executable entry of an installed `@automovie/host`. */
export interface IProductionHost {
  /**
   * Run a full process vector for the production and return its status.
   *
   * @param executable The launcher's executable. It is missing while the
   *   launcher runs from an unbuilt source tree.
   */
  run(
    argv: readonly string[],
    root: string,
    executable: string,
  ): Promise<number>;
}
