/** The executable entry of an installed `@automovie/host`. */
export interface IProductionHost {
  /** Run a full process vector for the production and return its status. */
  run(
    argv: readonly string[],
    root: string,
    commandDirectory: string,
  ): Promise<number>;
}
