/** Encoded bytes that can be embedded in GLB or delivered as relative files. */
export interface IGltfImage {
  /** The encoding carried by the payload. */
  readonly mimeType: "image/png" | "image/jpeg";
  /** Privately captured payload, transferred once to a glTF sidecar. */
  readonly bytes: Uint8Array<ArrayBuffer>;
}
