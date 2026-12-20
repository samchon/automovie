/** A material site before display corrections. */
export interface IAutoMoviePerformanceSite {
  readonly type: "site";
  readonly performer: string;
  readonly path: readonly [string, ...string[]];
  readonly feature?: never;
}
