/** A site after skinning and contact corrections. */
export interface IAutoMoviePerformanceDisplaySite {
  readonly type: "display-site";
  readonly performer: string;
  readonly path: readonly [string, ...string[]];
  readonly feature?: never;
}
