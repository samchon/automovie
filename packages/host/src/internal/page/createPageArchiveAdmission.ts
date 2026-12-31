import { MEMORY_BUDGET_BYTES } from "../budget/MEMORY_BUDGET_BYTES";
import { PAGE_ARCHIVE_BYTES } from "./PAGE_ARCHIVE_BYTES";

/**
 * Reserve a server's transfer capacity before starting work. A caller returns
 * the reservation after its last writer finishes. A queued large transfer
 * keeps its place even if a smaller one would fit first.
 *
 * Keep half the budget for retained archives where possible. The other half
 * must still admit one legal resolved job, whose size is unknown until built.
 */
export function createPageArchiveAdmission(
  signal: AbortSignal,
  concurrency: number = 4,
  maximumBytes: number = Math.max(PAGE_ARCHIVE_BYTES, Math.floor(MEMORY_BUDGET_BYTES / 2)),
): (bytes: number) => Promise<() => void> {
  const queue: Set<IWaiter> = new Set();
  let active: number = 0;
  let reserved: number = 0;
  signal.addEventListener("abort", (): void => {
    for (const waiter of queue) waiter.reject(signal.reason);
    queue.clear();
  }, { once: true });

  function drain(): void {
    for (const next of queue) {
      if (active >= concurrency || reserved + next.bytes > maximumBytes) return;
      queue.delete(next);
      ++active;
      reserved += next.bytes;
      let released = false;
      next.resolve((): void => {
        if (released) return;
        released = true;
        --active;
        reserved -= next.bytes;
        drain();
      });
    }
  }

  return (bytes) => new Promise((resolve, reject) => {
    signal.throwIfAborted();
    if (!Number.isSafeInteger(bytes) || bytes < 0 || bytes > maximumBytes)
      throw new RangeError("Archive exceeds transfer budget");
    queue.add({ bytes, resolve, reject });
    drain();
  });
}

interface IWaiter {
  readonly bytes: number;
  readonly resolve: (release: () => void) => void;
  readonly reject: (error: unknown) => void;
}
