import { addAbortListener } from "node:events";

/**
 * Stop waiting even if an author leaves a promise unresolved. Observe late
 * rejection without retaining the production hook or starting a second load.
 * Native imports cannot interrupt synchronous code or close an author's handles.
 */
export async function awaitProductionLoad<T>(
  signal: AbortSignal,
  load: () => Promise<T>,
): Promise<T> {
  signal.throwIfAborted();
  let listener: Disposable | undefined;
  try {
    return await new Promise<T>((
      resolve: (value: T | PromiseLike<T>) => void,
      reject: (reason: unknown) => void,
    ): void => {
      listener = addAbortListener(signal, (): void => reject(signal.reason));
      load().then(resolve).catch(reject);
    });
  } finally {
    listener?.[Symbol.dispose]();
  }
}
