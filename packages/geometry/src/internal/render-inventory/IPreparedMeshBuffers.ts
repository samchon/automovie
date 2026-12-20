/**
 * Typed-array backing for an `IAutoMovieMesh`'s base attributes attached under
 * `Symbol.for("automovie.preparedMeshBuffers")`.
 *
 * Mirrors `@automovie/human` and `@automovie/render` so render-inventory
 * accounting reads decoded meshes without triggering lazy `number[]` boxing.
 */
export interface IPreparedMeshBuffers {
  /** Flat `Float32Array` vertex positions `[x, y, z, ...]`. */
  positions?: Float32Array;
  /** Flat `Float32Array` vertex normals `[nx, ny, nz, ...]`. */
  normals?: Float32Array;
  /** Flat `Float32Array` texture coordinates `[u, v, ...]`. */
  uvs?: Float32Array;
  /** Flat `Float32Array` linear RGB vertex colors `[r, g, b, ...]`. */
  colors?: Float32Array;
  /** Per-vertex `Float32Array` normal-map relief weights. */
  reliefWeights?: Float32Array;
  /** Contiguous `Uint16Array` or `Uint32Array` triangle index buffer. */
  indices?: Uint16Array | Uint32Array;
}
