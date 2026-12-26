/**
 * What one Node-side preparation of an archive needs.
 *
 * The entry module exports `prepareArchive`, a function of the spec that makes the
 * archive and resolves to its content identity with the complete bytes. The entry never
 * touches the store: the host stages, verifies and publishes the archive.
 */
export interface IPageArchiveRequest {
  /** The preparation entry module's absolute path, inside the production. */
  entry: string;

  /** The preparation input, decoded from the request body. */
  spec: unknown;

  /** Host shutdown cancels preparation for every coalesced client. */
  signal?: AbortSignal;

  /** A named stage that this invocation has finished. */
  onStage?: (stage: string) => void;

  /**
   * The staging file the archive is written to.
   *
   * The caller moves it into the content-addressed store after verifying the
   * report. A scratch bundle appears beside it while the preparation runs and
   * is removed when the run settles.
   */
  output: string;
}
