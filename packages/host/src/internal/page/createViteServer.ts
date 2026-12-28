/**
 * Create a Vite server that leaves SIGTERM to the command.
 *
 * A Vite server that listens by itself adds a SIGTERM listener that closes the
 * server and exits the process (`setupSIGTERMListener`). That would end the
 * command before it closes its browser, removes its staging and releases its
 * reservation. Vite offers no option against it outside its middleware mode,
 * which would need a server and a web socket of our own. So with a signal,
 * which says that the caller closes the server on an interruption, the
 * listeners that this creation added are taken off again. Vite's own `close`
 * then finds nothing to take off.
 */
export async function createViteServer<Server>(
  create: () => Promise<Server>,
  signal: AbortSignal | undefined,
): Promise<Server> {
  if (signal === undefined) return create();
  signal.throwIfAborted();
  const earlier: ReadonlySet<NodeJS.SignalsListener> = new Set(
    process.listeners("SIGTERM"),
  );
  try {
    return await create();
  } finally {
    for (const listener of process.listeners("SIGTERM"))
      if (!earlier.has(listener)) process.off("SIGTERM", listener);
  }
}
