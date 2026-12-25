/** The GPU bytes of a near-square float texture that holds a table of texels. */
export function measureTableBytes(texels: number): number {
  const side: number = Math.ceil(Math.sqrt(texels));
  return texels === 0
    ? 0
    : side * Math.ceil(texels / side) * 4 * Float32Array.BYTES_PER_ELEMENT;
}
