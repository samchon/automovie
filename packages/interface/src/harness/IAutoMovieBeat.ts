/**
 * One planned shot, described in words before it is blocked and performed.
 *
 * Its id joins the beat with its blocking and performance. Ids are nonblank and
 * stay unique without regard to case, and the name, the summary and the
 * duration hint are stated. Screenplay serialization prints name and summary in
 * its flat form, and the hint supplies no computed duration.
 */
export interface IAutoMovieBeat {
  /** Stable id, referenced by the shot built from it. */
  id: string;

  /**
   * Short, non-empty title ("the charge", "the rear").
   *
   * @minLength 1
   */
  name: string;

  /**
   * What happens in this beat, in non-empty prose: the brief the blocking stage
   * works to.
   *
   * @minLength 1
   */
  summary: string;

  /**
   * Rough length in seconds the script imagines, finite and `> 0`. No stage
   * derives the shot's duration from it.
   */
  durationHint: number;
}
