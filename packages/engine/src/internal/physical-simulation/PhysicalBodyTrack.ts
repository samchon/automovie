import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePhysicalSimulationInput,
} from "@automovie/interface";

import type { TrackPhysicalWorldPhysicalScene } from "./TrackPhysicalWorldPhysicalScene";

/**
 * Track one body at one substep of a step, given the interval's scene read so
 * far, and return the scene it leaves.
 */
export type PhysicalBodyTrack = (
  diagnostics: IAutoMoviePhysicalSimulationInput.IDiagnostic[],
  recovery: Record<string, IAutoMoviePhysicalRecoveryState>,
  contacts: readonly IAutoMovieContactReceipt[],
  t: number,
  scene: TrackPhysicalWorldPhysicalScene | undefined,
) => TrackPhysicalWorldPhysicalScene | undefined;
