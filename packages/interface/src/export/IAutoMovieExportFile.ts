/** One owned output file with a portable name relative to the delivery root. */
export interface IAutoMovieExportFile {
  /** Collision-free relative name, independent of source names and paths. */
  readonly name: string;

  /** Media type for a browser download or host response. */
  readonly mimeType: "model/gltf+json" | "model/gltf-binary" | "application/octet-stream" | "image/png" | "image/jpeg" | "application/json";

  /** Caller-owned bytes. Mutating them cannot change another result. */
  readonly bytes: Uint8Array<ArrayBuffer>;
}
