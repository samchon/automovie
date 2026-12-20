/** A material site before display corrections. */
export interface IAutoMoviePerformanceSite {
  readonly type: "site";
  readonly performer: string;
  /** A Human site uses one socket or region name with +Y outward and +Z forward. */
  readonly path: readonly [string, ...string[]];
  readonly feature?: never;
}
