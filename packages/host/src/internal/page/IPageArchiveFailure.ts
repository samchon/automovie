/** Why a requested archive was not prepared, as the page and the command read it. */
export interface IPageArchiveFailure {
  /** What the archive is for: the requester's name for it, or its entry. */
  readonly subject: string;

  /**
   * Where the preparation failed: `build` of its program, `spawn`, `timeout`
   * or `exit` of its process, the `report` of its result, or the `store`.
   */
  readonly stage: string;

  /** The message of the step that failed. */
  readonly error: string;
}
