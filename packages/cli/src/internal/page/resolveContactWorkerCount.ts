import { availableParallelism } from "node:os";

/**
 * Resolve the deterministic worker count for CLI self-contact baking.
 *
 * Precedence follows `libigl/include/igl/default_num_threads.h` L18-21
 * (`fef4d6da6a19`, MPL-2.0) with grain-bounded auto-cap following
 * `pbrt-v3/src/core/parallel.cpp` L184-239 (`13d871faae88`, BSD-2-Clause):
 * 1. Explicit `requested` count when provided (`0` selects synchronous
 *    fallback; `1` spawns one worker for 1/N parity checks).
 * 2. Environment variable `AUTOMOVIE_HUMAN_WORKERS` when set to a nonnegative
 *    integer string.
 * 3. `os.availableParallelism()` capped at `min(MAX_CONTACT_WORKERS, maxAutoWorkers)`
 *    (returning `0` on single-core hosts or when `maxAutoWorkers === 0` so
 *    synchronous fallback avoids thread startup and bundle re-parse overhead).
 */
export function resolveContactWorkerCount(
  requested?: number,
  envValue: string | undefined = process.env.AUTOMOVIE_HUMAN_WORKERS,
  parallelism: number = availableParallelism(),
  maxAutoWorkers?: number,
): number {
  if (requested !== undefined)
    return Math.max(0, Math.min(MAX_CONTACT_WORKERS, Math.floor(requested)));
  if (envValue !== undefined && /^\d+$/u.test(envValue.trim()))
    return Math.max(
      0,
      Math.min(MAX_CONTACT_WORKERS, Number.parseInt(envValue.trim(), 10)),
    );
  const autoCap: number =
    maxAutoWorkers === undefined
      ? MAX_CONTACT_WORKERS
      : Math.max(0, Math.min(MAX_CONTACT_WORKERS, Math.floor(maxAutoWorkers)));
  const cores: number = Math.max(1, Math.floor(parallelism));
  if (autoCap === 0 || cores <= 1) return 0;
  return Math.min(autoCap, cores);
}

/**
 * Upper bound on contact worker threads per preparation child, matching
 * `libigl`'s default fallback cap and keeping per-worker region BVH memory
 * bounded on high-core-count machines.
 */
const MAX_CONTACT_WORKERS: number = 8;
