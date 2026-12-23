/** An archive was prepared, and the host could not store it. */
export interface IPageArchiveStoreFailure {
  /** Discriminates a failed preparation. */
  success: false;

  /** Distinguishes a failure of the host's own store. */
  type: "store";

  /** What the check or the write of the archive reported. */
  message: string;
}
