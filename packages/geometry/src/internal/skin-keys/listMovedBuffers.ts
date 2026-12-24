/** List the memory that a message can hand over, each buffer once. */
export function listMovedBuffers(
  arrays: readonly (ArrayBufferView | null)[],
): ArrayBuffer[] {
  const buffers: Set<ArrayBuffer> = new Set();
  // An empty array may be one that every surface shares.
  for (const array of arrays)
    if (
      array !== null &&
      array.byteLength !== 0 &&
      array.buffer instanceof ArrayBuffer
    )
      buffers.add(array.buffer);
  return [...buffers];
}
