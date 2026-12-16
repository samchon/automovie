import type { IHumanSkinContactWorkerPoolProfile } from "./IHumanSkinContactWorkerPoolProfile";

/**
 * Create a fresh, zero-initialized opt-in profile record for the CLI contact
 * worker pool and child runner.
 */
export function createHumanSkinContactWorkerPoolProfile(): IHumanSkinContactWorkerPoolProfile {
  return {
    workerCount: 0,
    deferReady: false,
    spawnMs: 0,
    readyWaitMs: 0,
    pieceWaitMs: 0,
    failedOverlapWaitMs: 0,
    joinsTruncated: false,
    sharedPackMs: 0,
    closeMs: 0,
    fitRegions: {
      calls: 0,
      items: 0,
      queueBatches: 0,
      sliceBatches: 0,
      totalMs: 0,
      waitMs: 0,
      drainMs: 0,
    },
    initBake: {
      calls: 0,
      totalMs: 0,
      waitMs: 0,
    },
    sampleWaves: {
      calls: 0,
      items: 0,
      queueBatches: 0,
      sliceBatches: 0,
      totalMs: 0,
      waitMs: 0,
      drainMs: 0,
      maxWaveRequests: 0,
      minWaveRequests: 0,
    },
    clearBake: {
      calls: 0,
      totalMs: 0,
      waitMs: 0,
    },
    retryClearBake: {
      calls: 0,
      totalMs: 0,
      waitMs: 0,
    },
    perWorker: [],
    truncated: false,
  };
}
