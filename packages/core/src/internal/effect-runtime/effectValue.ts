import { AutoMovieGeometryMath } from "@automovie/geometry";
const mixSeed = AutoMovieGeometryMath.mixSeed;

/**
 * Preserve the compiled-effect v1 stream while the public multi-part sampler
 * serves new domains. The effect digest does not carry a sampler version, so
 * changing this fold would make identical compiled bytes replay differently.
 */
export function effectValue(
  seed: number,
  index: number,
  domain: number,
): number {
  let state: number = mixSeed(seed, domain);
  state = mixSeed(index, state);
  state = (state + 0x6d2b79f5) >>> 0;
  let output: number = state;
  output = Math.imul(output ^ (output >>> 15), output | 1);
  output ^= output + Math.imul(output ^ (output >>> 7), output | 61);
  return ((output ^ (output >>> 14)) >>> 0) / 4_294_967_296;
}
