/*
 * The mix's own accumulation can overflow the Float32 master even from
 * representable sources and gains; refuse that product before the limiter
 * reads an infinite peak as merely loud.
 */
export function assertMixWithinFloat32(pcm: Float32Array<ArrayBufferLike>): void {
  for (let index: number = 0; index < pcm.length; index++)
    if (Math.abs(pcm[index]!) === Infinity)
      throw new Error(
        `Production sound generated production mix overflowed Float32 at index ${index}.`,
      );
}
