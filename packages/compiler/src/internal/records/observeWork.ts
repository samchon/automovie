import type { IAutoMovieCompilerExecution } from "../../session";
import type { IStore } from "./IStore";

/** Tell the observer of a session that a piece of work begins, and when it ended. */
export function observeWork<T>(
  store: IStore,
  event: IAutoMovieCompilerExecution | undefined,
  operation: () => T,
): T {
  if (!store.observe || !event) return operation();
  let complete: (() => void) | undefined;
  store.observe(event, (close) => {
    complete = close;
  });
  try {
    return operation();
  } finally {
    complete?.();
  }
}
