/**
 * One Mulberry32 output step from a 32-bit state: the next state and a sample in `[0, 1)`.
 *
 * @reference [Mulberry32 (Tommy Ettinger)](https://gist.github.com/tommyettinger/46a874533244883189143505d203312c): 32-bit state increment 0x6d2b79f5 and output mixing shifts 15, 7, 14 with odd mask 61
 */
export function mulberry32Step(state: number): { readonly state: number; readonly value: number } {
  const next: number = (state + 0x6d2b79f5) >>> 0;
  let output: number = next;
  output = Math.imul(output ^ (output >>> 15), output | 1);
  output ^= output + Math.imul(output ^ (output >>> 7), output | 61);
  return { state: next, value: ((output ^ (output >>> 14)) >>> 0) / 4_294_967_296 };
}
