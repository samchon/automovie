import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieHostCapture } from "../../capture/AutoMovieHostCapture";
import type { IAutoMovieHostChromium } from "../../capture/IAutoMovieHostChromium";
import type { IAutoMovieHostChromiumLaunchOptions } from "../../capture/IAutoMovieHostChromiumLaunchOptions";
import { launchCaptureChromium } from "./launchCaptureChromium";

describe("launchCaptureChromium", () => {
  test("releases a launched browser if its version cannot be read", async () => {
    const fault = new Error("version");
    const cleanup = new Error("close");
    let closes = 0;
    await assert.rejects(launchCaptureChromium({
      backend: "software",
      env: {},
      chromium: {
        launch: async () => ({
          version(): never { throw fault; },
          newPage: (): never => assert.fail("unexpected page"),
          close: async (): Promise<never> => {
            ++closes;
            throw cleanup;
          },
        }),
      },
    }), (error: unknown) => {
      assert.ok(error instanceof AggregateError);
      assert.equal(error.cause, fault);
      assert.deepEqual(error.errors, [fault, cleanup]);
      return true;
    });
    assert.equal(closes, 1);
  });

  test("launches headless on the requested backend and reports the browser version", async () => {
    const browser: IAutoMovieHostChromium.IBrowser = {
      version: (): string => "151.0.7922.34",
      newPage: (): never => assert.fail("launching should not open a page"),
      close: async (): Promise<void> => {},
    };
    const cases: readonly [
      AutoMovieHostCapture.ILaunchChromiumProps["backend"],
      string[],
      string,
    ][] = [
      [
        "gpu",
        ["--use-gl=angle", "--use-angle=default", "--ignore-gpu-blocklist"],
        "gpu; Chromium 151.0.7922.34",
      ],
      [
        "software",
        ["--use-gl=angle", "--use-angle=swiftshader"],
        "swiftshader; Chromium 151.0.7922.34",
      ],
    ];
    for (const [backend, args, identity] of cases) {
      const launched: AutoMovieHostCapture.IChromiumLaunch =
        await launchCaptureChromium({
          backend,
          env: {},
          chromium: {
            launch: async (
              options: IAutoMovieHostChromiumLaunchOptions,
            ): Promise<IAutoMovieHostChromium.IBrowser> => {
              assert.deepEqual(options, { headless: true, args });
              return browser;
            },
          },
        });
      assert.equal(launched.browser, browser);
      assert.equal(launched.backend, identity);
    }
  });

  test("keeps Playwright from ending the process when the caller handles its signals", async () => {
    let asked: IAutoMovieHostChromiumLaunchOptions | undefined;
    await launchCaptureChromium({
      backend: "software",
      env: {},
      signal: new AbortController().signal,
      chromium: {
        launch: async (options: IAutoMovieHostChromiumLaunchOptions) => {
          asked = options;
          return {
            version: (): string => "151",
            newPage: (): never => assert.fail("launching should not open a page"),
            close: async (): Promise<void> => {},
          };
        },
      },
    });
    assert.deepEqual([asked?.handleSIGINT, asked?.handleSIGTERM], [false, false]);
  });

  test("tells how to install a browser whatever the launch error says, unless one was named", async () => {
    const cause: Error = new Error("any text of the driver");
    for (const [env, message] of [
      [
        {},
        /did not start for the swiftshader backend\..*npx playwright-core install chromium-headless-shell.*CHROME_PATH/u,
      ],
      [
        { CHROME_PATH: process.execPath },
        /^Chromium did not start for the swiftshader backend from (?!.*playwright-core install)/u,
      ],
    ] as const)
      await assert.rejects(
        launchCaptureChromium({
          backend: "software",
          env,
          chromium: {
            launch: async (): Promise<never> => {
              throw cause;
            },
          },
        }),
        (error: unknown): boolean =>
          error instanceof Error &&
          error.cause === cause &&
          message.test(error.message),
      );
  });

  test("refuses a named executable that is no file before it launches", async () => {
    await assert.rejects(
      launchCaptureChromium({
        backend: "software",
        env: { CHROME_PATH: `${process.execPath}.absent` },
        chromium: {
          launch: (): never => assert.fail("nothing should be launched"),
        },
      }),
      /^Error: CHROME_PATH names no file: .*\.absent\./u,
    );
  });
});
