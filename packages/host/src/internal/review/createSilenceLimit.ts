import type { ISilenceLimit } from "./ISilenceLimit";

/**
 * Bound waits by the silence of what they wait for, not by their whole length.
 *
 * @param timeout Longest silence, milliseconds.
 */
export function createSilenceLimit(timeout: number): ISilenceLimit {
  let restart: (() => void) | undefined;
  return {
    hear: (): void => restart?.(),
    wait: async (what: string, task: Promise<unknown>): Promise<void> => {
      let timer: NodeJS.Timeout | undefined;
      try {
        await Promise.race([
          task,
          new Promise<never>((_resolve, reject): void => {
            restart = (): void => {
              clearTimeout(timer);
              timer = setTimeout(
                (): void =>
                  reject(
                    new Error(
                      `${what} did not finish, and the page reported nothing for ${timeout / 1000} s; --timeout-ms sets another budget.`,
                    ),
                  ),
                timeout,
              );
            };
            restart();
          }),
        ]);
      } finally {
        restart = undefined;
        clearTimeout(timer);
      }
    },
  };
}
