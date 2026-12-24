import type { IAutoMovieResolvedRig } from "./IAutoMovieResolvedRig";

/** One site of an admitted rig. */
export interface IAutoMovieResolvedSite {
  /** Id in the rig. */
  readonly id: string;

  /** Number of its link, -1 for a site on a loose part. */
  readonly link: number;

  /** Number of its loose part, -1 for a site on a link. */
  readonly loose: number;

  /**
   * For a site on a loose part that links hold: the last link that all of them have in
   * common, with the site in it while every coordinate and the matter are at rest. Absent for
   * a site on a link and for one on a part that nothing holds.
   */
  readonly carried?: IAutoMovieResolvedRig.IFixed;
}
