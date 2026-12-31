import type { IBicycleChain } from "./IBicycleChain";

export interface IBicycleBuild {
  readonly crank: number;
  readonly axle: number;
  readonly pedal: number;
  readonly grip: number;
  readonly stemRise: number;
  readonly seatTube: number;
  readonly saddle: { readonly thick: number; readonly wide: number; readonly nose: number };
  readonly tubes: {
    readonly bracket: number; readonly head: number; readonly steerer: number;
    readonly top: number; readonly stays: number; readonly foot: number;
    readonly neck: number; readonly down: number;
  };
  readonly chain: IBicycleChain;
}
