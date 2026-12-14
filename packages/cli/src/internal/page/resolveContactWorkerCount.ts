import { availableParallelism } from "node:os";

/**
 * Resolve the deterministic worker count for CLI self-contact baking.
 *
 * Precedence follows `libigl/include/igl/default_num_threads.h` L18-21
 * (`fef4d6da`, MPL-2.0):
 * 1. Explicit `requested` count when provided (`0` selects synchronous
 *    fallback; `1` spawns one worker for 1/N parity checks).
 * 2. Environment variable `AUTOMOVIE_HUMAN_WORKERS` when set to a nonnegative
 *    integer string.
 * 3. `os.availableParallelism()` capped at `MAX_CONTACT_WORKERS` (returning
 *    `0` on single-core hosts so synchronous fallback avoids thread overhead).
 */
export function resolveContactWorkerCount(
  requested?: number,
  envValue: string | undefined = process.env.AUTOMOVIE_HUMAN_WORKERS,
  parallelism: number = availableParallelism(),
): number {
  if (requested !== undefined)
    return Math.max(0, Math.min(MAX_CONTACT_WORKERS, Math.floor(requested)));
  if (envValue !== undefined && /^\d+$/u.test(envValue.trim()))
    return Math.max(
      0,
      Math.min(MAX_CONTACT_WORKERS, Number.parseInt(envValue.trim(), 10)),
    );
  const cores: number = Math.max(1, Math.floor(parallelism));
  if (cores <= 1) return 0;
  return Math.min(MAX_CONTACT_WORKERS, cores);
}

/**
 * Upper bound on contact worker threads per preparation child, matching
 * `libigl`'s default fallback cap and keeping per-worker region BVH memory
 * bounded on high-core-count machines.
 */
const MAX_CONTACT_WORKERS: number = 8;
