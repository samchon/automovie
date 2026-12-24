/**
 * One decoded glTF/GLB container with parsed JSON and optional borrowed BIN
 * view.
 */
export interface IParsedContainer {
  /** Parsed JSON document, whose structure nobody has checked yet. */
  json: unknown;

  /**
   * Container kind, told apart by the bytes.
   */
  format: "gltf" | "glb";

  /** Read-only view of the GLB binary chunk, or null without one. */
  bin: Uint8Array | null;
}
