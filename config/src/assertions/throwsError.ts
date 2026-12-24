import { isErrorThrown } from "../internal/comparison/isErrorThrown.ts";

/**
 * Observe an Error thrown synchronously by an action. The message must contain
 * every supplied fragment. A normal return, including a returned Promise,
 * produces false.
 */
export function throwsError(
  task: () => unknown,
  messageIncludes: string | readonly string[] = [],
): boolean {
  return isErrorThrown(task, messageIncludes);
}
