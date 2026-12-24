/**
 * Fold a safe-integer seed into a salted 32-bit state.
 *
 * Both 32-bit words of the seed take part, so seeds 2^32 apart stay distinct.
 *
 * @reference [hash-prospector](https://github.com/skeeto/hash-prospector): the steps and constants of `lowbias32`
 */
export function mixSeed(seed: number, salt: number): number {
  const integer: number = Math.trunc(seed);
  const low: number = integer >>> 0;
  const high: number = Math.floor(integer / 4_294_967_296) >>> 0;
  let value: number = (salt ^ low) >>> 0;
  value = Math.imul(value ^ (value >>> 16), 0x7feb352d);
  value = Math.imul(value ^ (value >>> 15) ^ high, 0x846ca68b);
  return (value ^ (value >>> 16)) >>> 0;
}
