/**
 * Typed-array backing for an `IAutoMovieMesh`'s base attributes attached under
 * `PREPARED_MESH_BUFFERS`.
 *
 * Each present field holds the exact binary32 or unsigned integer view decoded
 * from a prepared skin archive. Consumers that understand this internal slot
 * read the typed buffers directly without triggering lazy `number[]` boxing.
 */
export interface IPreparedMeshBuffers {
  positions?: Float32Array;
  normals?: Float32Array;
  uvs?: Float32Array;
  colors?: Float32Array;
  reliefWeights?: Float32Array;
  indices?: Uint16Array | Uint32Array;
}
