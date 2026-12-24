import { AutoMovieGeometryRenderInventoryOperations } from "@automovie/geometry";
import type { IAutoMovieMesh } from "@automovie/interface";

/**
 * Bytes of a copy of the present arrays, the further coordinate sets included. A
 * typed array keeps its width, and an ordinary one holds binary64 numbers.
 */
export function countMeshStreamBytes(mesh: IAutoMovieMesh): number {
  let bytes: number = 0;
  for (
    const name of
    AutoMovieGeometryRenderInventoryOperations.MESH_STREAM_NAMES
  )
    count(mesh[name]);
  for (const set of mesh.moreUvs ?? []) count(set);
  return bytes;

  function count(
    values: number[] | Float32Array | Uint16Array | Uint32Array | null | undefined,
  ): void {
    if (values)
      bytes +=
        Array.isArray(values) ? values.length * Float64Array.BYTES_PER_ELEMENT : values.byteLength;
  }
}
