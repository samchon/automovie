/** A file of `write`, and what its reader expects. */
export interface IReadArrayArchiveProps {
  /** The whole file. It is read and not kept. */
  readonly bytes: Uint8Array;

  /**
   * Texts that the file must state, compared before any array is unpacked. Absent,
   * none is compared.
   */
  readonly metadata?: Readonly<Record<string, string>>;

  /** Bytes that all arrays together may take in memory. */
  readonly maximumArrayBytes: number;

  /**
   * Raw INFLATE (RFC 1951), given the length that has to come out. It may stop one
   * byte after it. Absent, a file with a packed array cannot be read.
   */
  readonly inflate?: (bytes: Uint8Array, length: number) => Uint8Array;

  /** SHA-256 as 32 bytes, such as a faster one of the host. Absent, the engine's own. */
  readonly digest?: (bytes: Uint8Array) => Uint8Array;
}
