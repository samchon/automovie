/** A host cancellation signal. Native AbortSignal instances satisfy this contract. */
export interface IAutoMovieExportSignal {
  /** Once true, no new resource read may start. */
  readonly aborted: boolean;
}
