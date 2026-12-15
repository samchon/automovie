import type { IHumanSkinContactWorkerPhaseProfile } from "./IHumanSkinContactWorkerPhaseProfile";

/**
 * Aggregated timings, batch counts, and wave-size bounds for `sampleWave`
 * dispatches in the CLI contact worker pool.
 */
export interface IHumanSkinContactWorkerSampleProfile
  extends IHumanSkinContactWorkerPhaseProfile {
  /** Largest request count submitted in a single `sampleWave` call. */
  maxWaveRequests: number;

  /** Smallest non-zero request count submitted in a single `sampleWave` call (`0` if none). */
  minWaveRequests: number;
}
