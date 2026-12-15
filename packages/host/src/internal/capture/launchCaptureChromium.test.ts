import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieHostCapture } from "../../capture/AutoMovieHostCapture";
import type { IAutoMovieHostChromium } from "../../capture/IAutoMovieHostChromium";
import type { IAutoMovieHostChromiumLaunchOptions } from "../../capture/IAutoMovieHostChromiumLaunchOptions";
import { launchCaptureChromium } from "./launchCaptureChromium";

describe("launchCaptureChromium", () => {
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

  test("explains a missing executable separately from other launch errors", async () => {
    const cases: readonly [Error, RegExp, boolean][] = [
      [
        new Error("browserType.launch: Executable doesn't exist at C:/chrome"),
        /npx playwright-core install chromium-headless-shell.*CHROME_PATH/u,
        true,
      ],
      [
        new Error("Target page, context or browser has been closed"),
        /did not start for the swiftshader backend/u,
        false,
      ],
    ];
    for (const [cause, message, installationHint] of cases)
      await assert.rejects(
        launchCaptureChromium({
          backend: "software",
          env: {},
          chromium: {
            launch: async (): Promise<never> => {
              throw cause;
            },
          },
        }),
        (error: unknown): boolean =>
          error instanceof Error &&
          error.cause === cause &&
          message.test(error.message) &&
          error.message.includes("playwright-core install") ===
            installationHint,
      );
  });
});
