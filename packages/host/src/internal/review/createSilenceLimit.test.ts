import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { createSilenceLimit } from "./createSilenceLimit";

test("createSilenceLimit prolongs a wait at each report and refuses a silent one", async (): Promise<void> => {
  vi.useFakeTimers();
  try {
    const { hear, wait } = createSilenceLimit(60);
    hear();
    const writing = wait(
      "Loading",
      (async (): Promise<void> => {
        for (let i: number = 0; i < 6; ++i) {
          await new Promise<void>((resolve): void => void setTimeout(resolve, 20));
          hear();
        }
      })(),
    );
    await vi.advanceTimersByTimeAsync(120);
    await writing;
    const rejected = assert.rejects(
      wait("Loading", new Promise<never>((): void => undefined)),
      /Loading did not finish, and the page reported nothing for 0\.06 s/u,
    );
    await vi.advanceTimersByTimeAsync(60);
    await rejected;
  } finally {
    vi.useRealTimers();
  }
});
