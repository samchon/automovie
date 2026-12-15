/** The archive a preparation staged, with its embedded content identity. */
export interface IHumanSkinPreparedArchive {
  /** Discriminates a completed preparation. */
  success: true;

  /** The content identity embedded in the staged archive. */
  identity: string;

  /** The staged archive's byte length. */
  bytes: number;
}
