/**
 * Name an interruption as what ended an operation.
 *
 * An abort closes browsers and child processes under the work that waits on
 * them, so that work fails with a message about them. The interruption takes
 * its place and keeps it as the cause. Any other failure stays as it is.
 */
export function describeInterruption(
  failure: unknown,
  signal: AbortSignal | undefined,
): unknown {
  if (signal?.aborted !== true || failure === signal.reason) return failure;
  const reason: unknown = signal.reason;
  return new Error(reason instanceof Error ? reason.message : String(reason), {
    cause: failure,
  });
}
