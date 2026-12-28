/**
 * Close a resource once, on the abort or when its owner asks, whichever comes
 * first.
 *
 * Closing it on the abort rejects the calls that still wait on it, so the
 * owner reaches its own cleanup, whose call then answers with that one close
 * and its failure.
 */
export function closeOnAbort(
  close: () => Promise<void>,
  signal: AbortSignal | undefined,
): () => Promise<void> {
  let closing: Promise<void> | undefined;
  function closeOnce(): Promise<void> {
    signal?.removeEventListener("abort", cancel);
    closing ??= close();
    return closing;
  }
  function cancel(): void {
    closeOnce().catch((): undefined => undefined);
  }
  if (signal?.aborted === true) cancel();
  else signal?.addEventListener("abort", cancel, { once: true });
  return closeOnce;
}
