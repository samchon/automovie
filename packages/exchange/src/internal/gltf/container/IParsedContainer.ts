/**
 * One decoded glTF/GLB container with parsed JSON and optional borrowed BIN
 * view.
 */
export interface IParsedContainer {
  /**
   * Strictly parsed JSON document awaiting structural/profile admission.
   */
  json: unknown;

  /**
   * Container kind, told apart by the bytes.
   */
  format: "gltf" | "glb";

  /**
   * Read-only view of the optional validated GLB BIN chunk, or null for absent
   * binary payload.
   */
  bin: Uint8Array | null;
}
