import { AutoMovieGeometryMath } from "@automovie/geometry";
const mixSeed = AutoMovieGeometryMath.mixSeed;

/** Pre-mix a stream seed and constant property domain once per prepared stream. */
export function prepareEffectDomain(seed: number, domain: number): number {
  return mixSeed(seed, domain);
}

/**
 * Evaluate the compiled-effect v1 stream from a pre-mixed `(seed, domain)` state.
 * Bit-for-bit identical to {@link effectValue}.
 */
export function effectValueFromDomain(
  domainState: number,
  index: number,
): number {
  let state: number = mixSeed(index, domainState);
  state = (state + 0x6d2b79f5) >>> 0;
  let output: number = state;
  output = Math.imul(output ^ (output >>> 15), output | 1);
  output ^= output + Math.imul(output ^ (output >>> 7), output | 61);
  return ((output ^ (output >>> 14)) >>> 0) / 4_294_967_296;
}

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
  return effectValueFromDomain(prepareEffectDomain(seed, domain), index);
}
