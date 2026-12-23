import type { MeshStreamName } from "./MeshStreamName";
import { MESH_STREAM_NAMES } from "./MESH_STREAM_NAMES";

/** Bytes of the present arrays once they are ordinary arrays of binary64 numbers. */
export function countMeshStreamBytes(
  streams: { readonly [K in MeshStreamName]?: ArrayLike<number> | null },
  skip: readonly MeshStreamName[] = [],
): number {
  let entries: number = 0;
  for (const name of MESH_STREAM_NAMES)
    if (!skip.includes(name)) entries += streams[name]?.length ?? 0;
  return entries * Float64Array.BYTES_PER_ELEMENT;
}
