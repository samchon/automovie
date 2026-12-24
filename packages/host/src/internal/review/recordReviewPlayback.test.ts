import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import { recordReviewPlayback } from "./recordReviewPlayback";

describe("recordReviewPlayback", () => {
  test("rejects with a startup script error as its cause and closes the browser without waiting for controls", async () => {
    await withOutput(async (out: string): Promise<void> => {
      const original: Error = new Error("startup script failed");
      const browser = recordingBrowser({ ready: false, failOn: "goto", error: original });
      await assert.rejects(
        recordReviewPlayback({ chromium: browser.chromium, url: "http://127.0.0.1/", seconds: 0, out, env: {} }),
        (error: unknown): boolean => error instanceof Error && error.cause === original,
      );
      // The controls never appear, so only the script error can settle the race.
      assert.deepEqual(browser.closed, { context: 0, browser: 1 });
    });
  });

  test("keeps a playback error as feedback beside the recorded video and closes context and browser once", async () => {
    await withOutput(async (out: string): Promise<void> => {
      const original: Error = new Error("playback script failed");
      const browser = recordingBrowser({ ready: true, failOn: "click", error: original });
      const report = await recordReviewPlayback({
        chromium: browser.chromium,
        url: "http://127.0.0.1/",
        seconds: 0,
        out,
        env: {},
      });
      assert.equal(report.video, "recorded.webm");
      assert.deepEqual(report.errors, ["playback script failed"]);
      assert.deepEqual(browser.closed, { context: 1, browser: 1 });
      // The context records its video into the output directory at the viewport size.
      assert.deepEqual(browser.contexts, [
        { viewport: { width: 1280, height: 900 }, recordVideo: { dir: out, size: { width: 1280, height: 900 } } },
      ]);
    });
  });
});

/**
 * An in-memory Chromium whose page emits one script error on navigation or on
 * Play, and whose controls appear only when `ready`.
 */
function recordingBrowser(props: { ready: boolean; failOn: "goto" | "click"; error: Error }): {
  chromium: unknown;
  closed: { context: number; browser: number };
  contexts: unknown[];
} {
  const closed = { context: 0, browser: 0 };
  const contexts: unknown[] = [];
  const listeners: ((error: Error) => void)[] = [];
  const emit = (): void => {
    for (const listener of listeners) listener(props.error);
  };
  const locator = {
    first: () => locator,
    waitFor: (): Promise<void> => (props.ready ? Promise.resolve() : new Promise<never>(() => {})),
    click: async (): Promise<void> => {
      if (props.failOn === "click") emit();
    },
    innerText: async (): Promise<string> => "0.00 / 1.00 s",
  };
  const page = {
    on: (_event: "pageerror", listener: (error: Error) => void): void => {
      listeners.push(listener);
    },
    exposeFunction: async (): Promise<void> => {},
    goto: async (): Promise<void> => {
      if (props.failOn === "goto") emit();
    },
    getByRole: () => locator,
    locator: () => locator,
    waitForTimeout: async (): Promise<void> => {},
    video: () => ({ path: async (): Promise<string> => "recorded.webm" }),
  };
  const chromium = {
    launch: async () => ({
      newContext: async (options: unknown) => {
        contexts.push(options);
        return {
          newPage: async () => page,
          close: async (): Promise<void> => {
            closed.context++;
          },
        };
      },
      close: async (): Promise<void> => {
        closed.browser++;
      },
    }),
  };
  return { chromium, closed, contexts };
}

async function withOutput(run: (out: string) => Promise<void>): Promise<void> {
  const out: string = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-playback-"));
  try {
    await run(out);
  } finally {
    await fs.rm(out, { recursive: true });
  }
}
