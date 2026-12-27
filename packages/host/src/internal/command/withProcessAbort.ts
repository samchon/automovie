import { describeInterruption } from "./describeInterruption";

/**
 * Run an operation with a signal that aborts on the first SIGINT or SIGTERM and
 * names it in its reason.
 *
 * Both listeners leave with that first signal, so Node ends the process on a
 * repeated one. They leave when the operation ends too. An operation that
 * fails after the signal fails with the interruption, which keeps what the
 * operation threw as its cause.
 */
export async function withProcessAbort<T>(
  operation: (signal: AbortSignal) => Promise<T>,
): Promise<T> {
  const controller: AbortController = new AbortController();
  function release(): void {
    process.off("SIGINT", cancel);
    process.off("SIGTERM", cancel);
  }
  function cancel(name: NodeJS.Signals): void {
    release();
    controller.abort(new DOMException(`Interrupted by ${name}.`, "AbortError"));
  }
  process.on("SIGINT", cancel);
  process.on("SIGTERM", cancel);
  try {
    return await operation(controller.signal);
  } catch (failure) {
    throw describeInterruption(failure, controller.signal);
  } finally {
    release();
  }
}
