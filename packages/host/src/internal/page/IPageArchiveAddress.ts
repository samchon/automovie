/** The folder and the file of one stored preparation. */
export interface IPageArchiveAddress {
  /** The folder of the producer, created before writes. */
  folder: string;

  /** The archive file, named by the preparation's content hash. */
  file: string;
}
