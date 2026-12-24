/** What makes one kind of archive, and how the host tells its archives apart. */
export interface IPageArchiveProducer {
  /**
   * Name of the producer: lower-case words and digits joined by hyphens. It
   * is part of the route, and a signed archive repeats it.
   */
  readonly name: string;

  /** Name of the function that a preparation entry exports. */
  readonly prepares: string;

  /**
   * Name of the module beside this one that makes an archive from a resolved
   * input alone. Absent when every request has to name an entry.
   */
  readonly entry?: string;

  /**
   * Whether the metadata of its archives names the producer. An archive of
   * another producer is then refused.
   */
  readonly signed: boolean;

  /** Metadata fields that must hold a JSON object as text. */
  readonly fields: readonly string[];

  /** Folders below the production's cache that hold its archives. */
  readonly folder: readonly [string, ...string[]];

  /**
   * SHA-256 under which an archive is stored.
   *
   * @param identity Digest of everything the archive is made from.
   * @param sdkIdentity Digest of the installed AutoMovie packages.
   */
  readonly address: (identity: string, sdkIdentity: string) => string;
}
