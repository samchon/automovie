/** One site of an admitted rig. */
export interface IAutoMovieResolvedSite {
  /** Id in the rig. */
  readonly id: string;

  /** Number of its link, -1 for a site on a loose part. */
  readonly link: number;

  /** Number of its loose part, -1 for a site on a link. */
  readonly loose: number;
}
