import type { IProductionContactMode } from "./IProductionContactMode";

/** Synthesis inputs prepared once for a mixed contact event. */
export interface IProductionContactVoice {
  /** Audible damped modes of all participants. */
  modes: IProductionContactMode[];

  /**
   * Noise-burst time constant: the declared time of the contact, or else the
   * longest contact of a participant.
   */
  burstSeconds: number;

  /** Impulse or impact speed divided by its reference. */
  level: number;

  /** Seconds until the slowest component has fallen by 60 dB. */
  seconds: number;
}
