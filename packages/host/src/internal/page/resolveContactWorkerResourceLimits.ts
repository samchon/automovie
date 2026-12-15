import type { ResourceLimits } from "node:worker_threads";

/**
 * Derive a per-compute-worker V8 heap ceiling from currently available memory.
 *
 * Keeps the child main thread and `workerCount` compute isolates within 80% of
 * available memory (`floor(freeMiB * 0.8 / (workerCount + 1))`), returning
 * `undefined` when available memory or the per-worker share falls below the
 * 512 MiB safety floor used by `runHumanSkinPreparation` so tight hosts do not
 * crash V8 during worker startup.
 */
export function resolveContactWorkerResourceLimits(
  availableMemoryBytes: number,
  workerCount: number,
): ResourceLimits | undefined {
  if (workerCount < 1) return undefined;
  const freeMiB: number = Math.floor(availableMemoryBytes / (1024 * 1024));
  if (freeMiB < MIN_WORKER_HEAP_MIB) return undefined;
  const perWorkerMiB: number = Math.floor(
    (freeMiB * HEAP_BUDGET_RATIO) / (workerCount + 1),
  );
  if (perWorkerMiB < MIN_WORKER_HEAP_MIB) return undefined;
  return { maxOldGenerationSizeMb: perWorkerMiB };
}

const MIN_WORKER_HEAP_MIB: number = 512;
const HEAP_BUDGET_RATIO: number = 0.8;
