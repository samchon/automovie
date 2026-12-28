import { setImmediate } from "node:timers/promises";

/**
 * Let a pending signal callback run, then stop when the operation is aborted.
 *
 * Call it before a commit and between long synchronous steps. An immediate
 * queued from I/O may run in the current check phase, so the next one is
 * queued from there and the loop polls at least once in between. Synchronous
 * author code still runs to its end.
 *
 * @throws The reason of the abort.
 */
export async function checkInterruption(
  signal: AbortSignal | undefined,
): Promise<void> {
  if (signal === undefined) return;
  signal.throwIfAborted();
  await setImmediate();
  signal.throwIfAborted();
  await setImmediate();
  signal.throwIfAborted();
}
