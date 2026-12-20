import type { IProductionContactMode } from "./IProductionContactMode";

/** Synthesis inputs prepared once for a mixed contact event. */
export interface IProductionContactVoice {
  /** Audible damped modes of all participants. */
  modes: IProductionContactMode[];

  /** Noise-burst time constant, set by the longest participant contact. */
  burstSeconds: number;

  /** Impact speed divided by the reference speed. */
  level: number;

  /** Seconds until the slowest component has fallen by 60 dB. */
  seconds: number;
}
