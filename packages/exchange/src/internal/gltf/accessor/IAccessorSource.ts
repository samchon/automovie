/** The accessors of one file with the bytes they read. */
export interface IAccessorSource {
  /**
   * Accessor records in source index order, `null` for one that cannot be read.
   * `accessorAt` opens one by its index.
   */
  accessors: unknown[];

  /** Buffer view records in source index order, `null` for one without bytes. */
  bufferViews: unknown[];

  /**
   * Bytes of every declared buffer, `null` for one whose bytes are missing. Data URI
   * arrays belong to the read, and sidecar and BIN bytes are borrowed from its
   * caller.
   */
  payloads: (Uint8Array | null)[];
}
