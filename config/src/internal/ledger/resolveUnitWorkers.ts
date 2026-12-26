/**
 * Resolve the bounded Vitest worker count for unit suites.
 *
 * Defaults to `Math.min(3, Math.max(1, cpus - 1))` so multi-core runners keep
 * one core free for the coordinator and OS while avoiding unbounded worker
 * memory growth. A positive integer `UNIT_WORKERS` value overrides the default.
 */
export function resolveUnitWorkers(
  cpus: number,
  requested?: string,
): number {
  if (requested !== undefined && requested.trim() !== "") {
    const parsed: number = Number(requested);
    if (Number.isInteger(parsed) && parsed >= 1) return parsed;
  }
  return Math.min(3, Math.max(1, Math.floor(cpus) - 1));
}
