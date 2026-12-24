/** Synthetic cargo dimensions, tare and filled sack mass for runtime cases. */
export const LOAD_INPUTS = {
  crate: { kind: "crate", length: 0.6, depth: 0.4, height: 0.28, mass: 2.5, load: 0 },
  sack: { kind: "sack", length: 0.413, depth: 0.41, height: 0.15, mass: 25 },
  steelDrum: { kind: "steelDrum" },
  keg: { kind: "keg", mass: 12 },
} as const;
