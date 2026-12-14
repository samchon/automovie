/** The version folder and archive file of one stored preparation. */
export interface IResolvedHumanSkinArchive {
  /** The version partition, created before writes. */
  folder: string;

  /** The archive file, named by the preparation's content hash. */
  file: string;
}
