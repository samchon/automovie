/**
 * The two top-level boxes a delivery probe reads, as their payload bytes.
 */
export interface IMp4File {
  /**
   * The `ftyp` payload, or `undefined` when the file has none.
   */
  fileType: Buffer | undefined;

  /**
   * The `moov` payload, or `undefined` when the file has none.
   */
  movie: Buffer | undefined;
}
