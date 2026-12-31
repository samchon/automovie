import type { AutoMovieHostRender } from "../../render/AutoMovieHostRender";

/** Hold both checkpoint reservations until the final concurrent read or write settles. */
export function holdCheckpointSession(
  session: AutoMovieHostRender.IRenderVideoSession,
  check?: () => void,
): AutoMovieHostRender.IRenderVideoSession {
  const pending = new Set<Promise<unknown>>();
  let closing: Promise<void> | undefined;
  function use<T>(start: () => Promise<T>): Promise<T> {
    if (closing) return Promise.reject(new Error("The checkpoint is closing."));
    let result: Promise<T>;
    try {
      check?.();
      result = start();
      if (check) result = result.then((value) => {
        check();
        return value;
      });
    } catch (cause) {
      return Promise.reject(cause);
    }
    pending.add(result);
    const release = (): void => { pending.delete(result); };
    void result.then(release).catch(release);
    return result;
  }
  return {
    subject: session.subject,
    backend: session.backend,
    frame: (...args) => use(() => session.frame(...args)),
    flow: (...args) => use(() => session.flow(...args)),
    ...(session.depth && {
      depth: (...args: Parameters<NonNullable<typeof session.depth>>) =>
        use(() => session.depth!(...args)),
    }),
    // Stop admission now. A renderer can request close inside start(), so
    // collect the pending calls after that synchronous registration finishes.
    close: (): Promise<void> => {
      closing ??= Promise.resolve()
        .then(() => Promise.allSettled(pending))
        .then(() => session.close());
      return closing;
    },
  };
}
