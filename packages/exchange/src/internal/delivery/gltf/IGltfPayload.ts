/** A privately decoded image and its content identity within one generation. */
export interface IGltfPayload {
  /** Exact compressed bytes of the source image. */
  readonly bytes: Uint8Array<ArrayBuffer>;

  /** SHA-256 of the bytes, used to locate possible duplicates. */
  readonly digest: string;
}
