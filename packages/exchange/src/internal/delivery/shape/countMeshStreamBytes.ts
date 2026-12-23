import { AutoMovieGeometryRenderInventoryOperations } from "@automovie/geometry";

/** Bytes of the present arrays once they are ordinary arrays of binary64 numbers. */
export function countMeshStreamBytes(
  streams: { readonly [K in AutoMovieGeometryRenderInventoryOperations.MeshStreamName]?: ArrayLike<number> | null },
  skip: readonly AutoMovieGeometryRenderInventoryOperations.MeshStreamName[] = [],
): number {
  let entries: number = 0;
  for (const name of AutoMovieGeometryRenderInventoryOperations.MESH_STREAM_NAMES)
    if (!skip.includes(name)) entries += streams[name]?.length ?? 0;
  return entries * Float64Array.BYTES_PER_ELEMENT;
}
