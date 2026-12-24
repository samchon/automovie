/**
 * An empty stream for the values of several meshes one after another.
 *
 * It is binary32 where every mesh that has the stream holds it so, and plain
 * otherwise, since one plain source may hold values that binary32 rounds.
 */
export function allocateStream(
  sources: readonly (number[] | Float32Array | null | undefined)[],
  length: number,
): number[] | Float32Array {
  let single: boolean = false;
  for (const source of sources) {
    if (source === null || source === undefined) continue;
    if (Array.isArray(source)) return new Array<number>(length);
    single = true;
  }
  return single ? new Float32Array(length) : new Array<number>(length);
}
