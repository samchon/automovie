/**
 * What one Node-side skin preparation needs.
 *
 * The entry module exports `prepareHumanSkinArchive(spec)`, which constructs,
 * realizes, prepares and encodes the skin and resolves to its content
 * identity with the complete archive bytes. The entry never touches the
 * store: the host stages, verifies and publishes the archive.
 */
export interface IHumanSkinPrepareRequest {
  /** The preparation entry module's absolute path, inside the production. */
  entry: string;

  /** The preparation input, decoded from the request body. */
  spec: unknown;

  /** Host shutdown cancels preparation for every coalesced client. */
  signal?: AbortSignal;

  /**
   * The staging file the archive is written to.
   *
   * The caller moves it into the content-addressed store after verifying the
   * report. A scratch bundle appears beside it while the preparation runs and
   * is removed when the run settles.
   */
  output: string;
}
