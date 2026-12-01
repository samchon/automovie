import { AutoMovieEngineMath } from "../AutoMovieEngineMath";

/*
 * Return one deterministic half-open [0, 1) sample from ordered seed parts.
 *
 * Callers must include a stable domain constant when the same identities feed
 * independent decisions such as misfire, hit, scale, or palette.
 */
export function seededValueMath(...values: number[]): number {
  let state: number = 0x9e3779b9;
  for (const value of values)
    state = AutoMovieEngineMath.mixSeed(value, state);
  state = (state + 0x6d2b79f5) >>> 0;
  let output: number = state;
  output = Math.imul(output ^ (output >>> 15), output | 1);
  output ^= output + Math.imul(output ^ (output >>> 7), output | 61);
  return ((output ^ (output >>> 14)) >>> 0) / 4_294_967_296;
}
