import type { IGltfUvMap } from "./IGltfUvMap";

/** Coordinates that a texture reads: a set of the source mesh under a map. */
export interface IGltfUvBinding {
  /**
   * Set of the source mesh. Zero is `uvs`, and one and up are the entries of `moreUvs`.
   *
   * @minimum 0
   */
  readonly set: number;

  /** Map applied to the set, or `null` for the set itself. */
  readonly map: IGltfUvMap | null;
}
