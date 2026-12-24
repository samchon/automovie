/** A material site before display corrections. */
export interface IAutoMoviePerformanceSite {
  readonly type: "site";
  readonly performer: string;
  /** Names from the body down to the site, which has the frame its rig declares. */
  readonly path: readonly [string, ...string[]];
  readonly feature?: never;
}
