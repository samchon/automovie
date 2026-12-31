import type { IAutoMoviePlayback } from "@automovie/interface";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import fsPromises, * as fs from "node:fs/promises";
import { syncBuiltinESMExports } from "node:module";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test, vi } from "vitest";

import { AutoMovieHostReview } from "../../review/AutoMovieHostReview";
import { recordReviewPlayback } from "./recordReviewPlayback";

describe("recordReviewPlayback", () => {
  const paired = "Publish playback metadata and movie bytes together or report recovery";
  test.each(["missing", "empty", "stale", "report", "restore", "success"])(paired + " for %s", async (mode) => {
    await withOutput(async (out) => {
      const video = path.join(out, "playback.webm");
      const report = path.join(out, "playback.json");
      const prior = mode !== "missing" && mode !== "empty";
      if (prior) {
        await fs.writeFile(video, "old movie");
        await fs.writeFile(report, "old report");
      }
      const browser = recordingBrowser({
        playback: playback([0, 1 / 24]), failOn: null, error: null,
        bytes: mode === "missing" || mode === "stale" ? null : mode === "empty" ? "" : "new movie",
      });
      const install = new Error("report install");
      const restore = new Error("movie restore");
      const rename = fsPromises.rename;
      const spy = vi.spyOn(fsPromises, "rename").mockImplementation(async (from, to) => {
        if (to === report && (mode === "report" || mode === "restore")) throw install;
        if (to === video && mode === "restore" && path.basename(String(from)) === "previous.webm") throw restore;
        await rename(from, to);
      });
      syncBuiltinESMExports();
      try {
        const run = AutoMovieHostReview.recordPlayback({ chromium: browser.chromium, url: URL, seconds: 0, out, env: {} });
        if (mode === "success") {
          const receipt = await run;
          assert.equal(receipt.video, video);
          assert.equal(await fs.readFile(video, "utf8"), "new movie");
          assert.equal(await fs.readFile(report, "utf8"), JSON.stringify(receipt, null, 2));
        } else if (mode === "restore") {
          const failure: unknown = await run.catch((error: unknown) => error);
          assert.ok(failure instanceof AggregateError);
          assert.equal(failure.cause, install);
          assert.deepEqual(failure.errors, [install, restore]);
          const stages = (await fs.readdir(out)).filter((name) => name.startsWith(".playback-"));
          assert.equal(stages.length, 1);
          const original = path.join(out, stages[0]!, "previous.webm");
          assert.ok(failure.message.includes(original));
          assert.equal(await fs.readFile(original, "utf8"), "old movie");
          await assert.rejects(fs.access(video), { code: "ENOENT" });
        } else {
          await assert.rejects(run, mode === "report" ? (error: unknown) => error === install : /playback\.webm/u);
          if (prior) assert.equal(await fs.readFile(video, "utf8"), "old movie");
          else assert.deepEqual(await fs.readdir(out), []);
        }
        if (prior && mode !== "success") assert.equal(await fs.readFile(report, "utf8"), "old report");
        assert.equal(browser.closed(), 1);
        assert.equal((await fs.readdir(out)).filter((name) => name.startsWith(".")).length, mode === "restore" ? 1 : 0);
      } finally {
        spy.mockRestore();
        syncBuiltinESMExports();
      }
    });
  });

  test("rejects with a startup script error as its cause and closes the browser", async () => {
    await withOutput(async (out: string): Promise<void> => {
      const original: Error = new Error("startup script failed");
      const browser = recordingBrowser({ playback: null, failOn: "goto", error: original });
      await assert.rejects(
        recordReviewPlayback({ chromium: browser.chromium, url: URL, seconds: 0, out, env: {} }),
        (error: unknown): boolean => error instanceof Error && error.cause === original,
      );
      // The playback never appears, so only the script error can settle the race.
      assert.equal(browser.closed(), 1);
      assert.deepEqual(browser.recorded, []);
    });
  });

  test("keeps browser warnings separate from recorded script errors", async () => {
    await withOutput(async (out) => {
      const browser = recordingBrowser({
        playback: playback([]), failOn: null, error: null,
        messages: [["warning", "incomplete pose"], ["info", "loading"], ["error", "missing pose"]],
      });
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      const error = vi.spyOn(console, "error").mockImplementation(() => {});
      try {
        const result = await recordReviewPlayback({
          chromium: browser.chromium, url: URL, seconds: 0, out, env: {},
        });
        assert.deepEqual(result.errors, []);
        assert.deepEqual(warn.mock.calls, [["Recorded page warning:", "incomplete pose"]]);
        assert.deepEqual(error.mock.calls, [["Recorded page console:", "missing pose"]]);
        assert.equal(browser.closed(), 1);
      } finally {
        warn.mockRestore();
        error.mockRestore();
      }
    });
  });

  test("records an upright film with its own pixels, every shown frame and the page's error", async () => {
    await withOutput(async (out: string): Promise<void> => {
      const browser = recordingBrowser({
        playback: playback([0, 1 / 24, 9 / 24]),
        failOn: "play",
        error: new Error("playback script failed"),
      });
      const record = await recordReviewPlayback({ chromium: browser.chromium, url: URL, seconds: 0, out, env: {} });
      assert.equal(record.version, 2);
      assert.deepEqual(record.size, { width: 1080, height: 1920 });
      assert.deepEqual(
        record.frames.map(({ mediaTime }) => mediaTime),
        [0, 1 / 24, 9 / 24],
      );
      assert.deepEqual(record.dropped, [{ from: 1 / 24, to: 9 / 24, frames: 7 }]);
      assert.deepEqual(record.errors, ["playback script failed"]);
      // Screencast writes to a private sibling staging folder, then installs playback.webm.
      assert.equal(browser.recorded.length, 2);
      const started = browser.recorded[0] as { path: string; size: { width: number; height: number } };
      assert.equal(path.dirname(path.dirname(started.path)), out);
      assert.ok(path.basename(path.dirname(started.path)).startsWith(".playback-"));
      assert.equal(path.basename(started.path), "playback.webm");
      assert.deepEqual(started.size, { width: 1400, height: 2060 });
      assert.equal(browser.recorded[1], "stopped");
      assert.equal(record.video, path.join(out, "playback.webm"));
      assert.equal(await fs.readFile(record.video, "utf8"), "recorded-webm");
      assert.equal(
        (await fs.readdir(out)).some((name) => name.startsWith(".playback-")),
        false,
      );
      assert.equal(browser.closed(), 1);
    });
  });

  test("preserves an existing playback.webm when recording fails or hangs", async () => {
    await withOutput(async (out: string): Promise<void> => {
      const existing: string = path.join(out, "playback.webm");
      await fs.writeFile(existing, "previous-webm");

      // Hung play() hits the bounded timeout instead of hanging forever.
      const hungPlayback: IAutoMoviePlayback = {
        ...playback([]),
        play: (): Promise<void> => new Promise<void>(() => {}),
      };
      const hungBrowser = recordingBrowser({
        playback: hungPlayback,
        failOn: null,
        error: null,
      });
      await assert.rejects(
        AutoMovieHostReview.recordPlayback({
          chromium: hungBrowser.chromium,
          url: URL,
          seconds: 0,
          timeout: 40,
          out,
          env: {},
        }),
        /did not finish/u,
      );
      assert.equal(await fs.readFile(existing, "utf8"), "previous-webm");
      assert.equal(hungBrowser.closed(), 1);
      assert.equal(
        (await fs.readdir(out)).some((name) => name.startsWith(".playback-")),
        false,
      );

      // Failing play() combined with a failing browser.close() preserves both with primary cause.
      const playError: Error = new Error("play rejected");
      const closeError: Error = new Error("close rejected");
      const failingBrowser = recordingBrowser({
        playback: {
          ...playback([]),
          play: async (): Promise<void> => {
            throw playError;
          },
        },
        failOn: null,
        error: null,
        closeError,
      });
      let rejected: unknown;
      try {
        await AutoMovieHostReview.recordPlayback({
          chromium: failingBrowser.chromium,
          url: URL,
          seconds: 0,
          timeout: 500,
          out,
          env: {},
        });
      } catch (error) {
        rejected = error;
      }
      assert.ok(rejected instanceof AggregateError);
      assert.equal(rejected.cause, playError);
      assert.deepEqual(rejected.errors, [playError, closeError]);
      assert.equal(await fs.readFile(existing, "utf8"), "previous-webm");
    });
  });

  test("an interruption closes the browser under the running playback and keeps the former video", async () => {
    await withOutput(async (out: string): Promise<void> => {
      await fs.writeFile(path.join(out, "playback.webm"), "previous-webm");
      const controller: AbortController = new AbortController();
      const browser = recordingBrowser({
        playback: {
          ...playback([]),
          play: (): Promise<void> => {
            controller.abort(new Error("Interrupted by SIGINT."));
            return new Promise<void>(() => {});
          },
        },
        failOn: null,
        error: null,
      });
      await assert.rejects(
        AutoMovieHostReview.recordPlayback({
          chromium: browser.chromium,
          url: URL,
          seconds: 0,
          timeout: 5_000,
          out,
          env: {},
          signal: controller.signal,
        }),
        /browser has been closed/u,
      );
      assert.equal(browser.closed(), 1);
      assert.deepEqual(await fs.readdir(out), ["playback.webm"]);
      assert.equal(
        await fs.readFile(path.join(out, "playback.webm"), "utf8"),
        "previous-webm",
      );
    });
  });

  test("refuses negative seconds and waits outside the timer range before launch", async () => {
    await withOutput(async (out: string): Promise<void> => {
      let launched: number = 0;
      const chromium = {
        launch: async () => {
          launched++;
          throw new Error("should not launch");
        },
      };
      for (const seconds of [-1, -0.001]) {
        await assert.rejects(
          AutoMovieHostReview.recordPlayback({ chromium, url: URL, seconds, out, env: {} }),
          RangeError,
        );
      }
      for (const timeout of [0, -10, 2_147_483_648]) {
        await assert.rejects(
          AutoMovieHostReview.recordPlayback({
            chromium,
            url: URL,
            seconds: 0,
            timeout,
            out,
            env: {},
          }),
          RangeError,
        );
      }
      // Each delay fits by itself. Together they exceed the timer by 1 ms.
      await assert.rejects(
        AutoMovieHostReview.recordPlayback({
          chromium, url: URL, seconds: 1, timeout: 2_147_482_648, out, env: {},
        }),
        RangeError,
      );
      assert.equal(launched, 0);
    });
  });

  test("names what a declared playback lacks", async () => {
    await withOutput(async (out: string): Promise<void> => {
      const { presented: _presented, page: _page, ...partial } = playback([]);
      const browser = recordingBrowser({ playback: partial as IAutoMoviePlayback, failOn: null, error: null });
      await assert.rejects(
        recordReviewPlayback({ chromium: browser.chromium, url: URL, seconds: 0, out, env: {} }),
        /has no page, presented$/u,
      );
      assert.equal(browser.closed(), 1);
    });
  });
});

const URL: string = "http://127.0.0.1/";

/** A page's playback that shows the given film seconds when it is played. */
function playback(seconds: readonly number[]): IAutoMoviePlayback {
  let listener: ((frame: IAutoMoviePlayback.IFrame) => void) | undefined;
  return {
    duration: 1,
    currentTime: 0,
    paused: true,
    size: { width: 1080, height: 1920 },
    frameRate: 24,
    ready: Promise.resolve(),
    play: async (): Promise<void> => {
      for (const mediaTime of seconds) listener?.({ mediaTime, wallTime: performance.now() / 1000 });
    },
    pause: (): void => {},
    page: () => ({ width: 1400, height: 2059.5 }),
    presented: (next): (() => void) => {
      listener = next;
      return (): void => {
        listener = undefined;
      };
    },
  };
}

/**
 * An in-memory Chromium whose page declares nothing but a playback, and which
 * emits one script error on navigation or on play. Closing it rejects the page
 * evaluation that still runs, as Playwright does.
 */
function recordingBrowser(props: {
  playback: IAutoMoviePlayback | null;
  failOn: "goto" | "play" | null;
  error: Error | null;
  closeError?: Error;
  bytes?: string | null;
  messages?: readonly [string, string][];
}): { chromium: unknown; closed: () => number; recorded: unknown[] } {
  let closed: number = 0;
  const recorded: unknown[] = [];
  const events = new EventEmitter();
  let leave!: (error: Error) => void;
  const left: Promise<never> = new Promise<never>((_resolve, reject): void => {
    leave = reject;
  });
  left.catch((): undefined => undefined);
  const host: IAutoMoviePlayback.IHost = globalThis as IAutoMoviePlayback.IHost;
  const page = {
    on: events.on.bind(events),
    exposeFunction: async (): Promise<void> => {},
    goto: async (): Promise<void> => {
      if (props.playback !== null) host.__automoviePlayback = props.playback;
      for (const [level, text] of props.messages ?? [])
        events.emit("console", { type: () => level, text: () => text });
      if (props.failOn === "goto") events.emit("pageerror", props.error);
    },
    waitForFunction: (run: () => boolean): Promise<void> =>
      run() ? Promise.resolve() : new Promise<never>(() => {}),
    evaluate: async (run: (input: unknown) => unknown, input: unknown): Promise<unknown> =>
      Promise.race([run(input), left]),
    setViewportSize: async (): Promise<void> => {},
    screencast: {
      start: async (options: { path: string; size: unknown }): Promise<void> => {
        recorded.push(options);
        if (props.bytes !== null) await fs.writeFile(options.path, props.bytes ?? "recorded-webm");
        if (props.failOn === "play") events.emit("pageerror", props.error);
      },
      stop: async (): Promise<void> => {
        recorded.push("stopped");
      },
    },
  };
  const chromium = {
    launch: async () => ({
      newPage: async () => page,
      close: async (): Promise<void> => {
        closed++;
        leave(new Error("Target page, context or browser has been closed"));
        delete host.__automoviePlayback;
        if (props.closeError !== undefined) throw props.closeError;
      },
    }),
  };
  return { chromium, closed: (): number => closed, recorded };
}

async function withOutput(run: (out: string) => Promise<void>): Promise<void> {
  const out: string = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-playback-"));
  try {
    await run(out);
  } finally {
    await fs.rm(out, { recursive: true });
  }
}
