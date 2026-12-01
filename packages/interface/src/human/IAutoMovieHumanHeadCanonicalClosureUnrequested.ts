/** No full closure has been requested yet. */
export interface IAutoMovieHumanHeadCanonicalClosureUnrequested {
  /**
   * Closure lifecycle discriminant "unrequested"; the failed branch
   * retains its thrown error.
   */
  readonly success: false;
  readonly type: "unrequested";
}
