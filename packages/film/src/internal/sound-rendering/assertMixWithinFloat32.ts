/**
 * Refuse a mix whose own accumulation overflowed the Float32 master.
 *
 * Representable sources and gains can still sum past the Float32 range, and
 * the limiter would read that infinite peak as merely loud. No later addition brings
 * such a sample back into the range, so the finished mix tells of all of them.
 *
 * @param pcm The finished mix.
 * @throws When any sample is beyond the range.
 */
export function assertMixWithinFloat32(
  pcm: Float32Array<ArrayBufferLike>,
): void {
  for (let index: number = 0; index < pcm.length; index++)
    if (!(Math.abs(pcm[index]!) < Infinity))
      throw new Error(
        `Production sound generated production mix overflowed Float32 at index ${index}.`,
      );
}
