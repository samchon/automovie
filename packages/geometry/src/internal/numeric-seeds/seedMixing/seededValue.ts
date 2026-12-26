import { mixSeed } from "./mixSeed";

/**
 * Draw one deterministic sample in `[0, 1)` from ordered seed parts.
 *
 * Initializes the 32-bit state with Knuth's golden-ratio constant
 * `0x9e3779b9 = floor(2^32 / phi)` (TAOCP Vol. 3 §6.4), folds each input part
 * via {@link mixSeed}, and applies Tommy Ettinger's Mulberry32 output step
 * (`+ 0x6d2b79f5`, shifts `15, 7, 14`, odd multipliers `| 1`, `| 61`, and
 * division by `2^32 = 4_294_967_296`).
 *
 * Include a distinct domain constant when the same identities feed independent
 * decisions.
 *
 * @reference [Mulberry32 (Tommy Ettinger)](https://gist.github.com/tommyettinger/46a874533244883189143505d203312c): 32-bit state increment 0x6d2b79f5 and output mixing shifts 15, 7, 14 with odd mask 61
 */
export function seededValue(...values: number[]): number {
  let state: number = 0x9e3779b9;
  for (const value of values) state = mixSeed(value, state);
  state = (state + 0x6d2b79f5) >>> 0;
  let output: number = state;
  output = Math.imul(output ^ (output >>> 15), output | 1);
  output ^= output + Math.imul(output ^ (output >>> 7), output | 61);
  return ((output ^ (output >>> 14)) >>> 0) / 4_294_967_296;
}
