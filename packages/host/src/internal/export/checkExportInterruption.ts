import { setImmediate } from "node:timers/promises";

/**
 * Let pending signal callbacks run before committing to the next phase.
 * An immediate queued from I/O may run in the current check phase. Queue
 * the next one from there so the loop polls at least once in between.
 * Synchronous author code still runs to completion.
 */
export async function checkExportInterruption(
  signal: AbortSignal,
): Promise<void> {
  signal.throwIfAborted();
  await setImmediate();
  signal.throwIfAborted();
  await setImmediate();
  signal.throwIfAborted();
}
