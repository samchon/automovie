import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { planCaptureChromiumLaunch } from "../internal/capture/planCaptureChromiumLaunch";
import { readCaptureHostOptions } from "../internal/capture/readCaptureHostOptions";
import { readCaptureVideoProbe } from "../internal/capture/readCaptureVideoProbe";
import { AutoMovieCliCapture } from "./AutoMovieCliCapture";
import type { IAutoMovieCliChromium } from "./IAutoMovieCliChromium";

describe("AutoMovieCliCapture", () => {
  test("delegates option reading, probing and Chromium launch to their internal owners", async () => {
    const values: ReadonlyMap<string, string> = new Map([
      ["module", "src/scene.ts"],
      ["subject", "opening"],
    ]);
    assert.deepEqual(
      AutoMovieCliCapture.readHostOptions(values),
      readCaptureHostOptions(values),
    );
    const log: string =
      "  Duration: 00:00:01.00, start: 0.000000\n" +
      "  Stream #0:0: Video: h264, yuv420p, 64x32, 30 fps, 30 tbr\n";
    assert.deepEqual(
      AutoMovieCliCapture.readVideoProbe(log),
      readCaptureVideoProbe(log),
    );
    assert.deepEqual(
      AutoMovieCliCapture.planChromiumLaunch("software", {}),
      planCaptureChromiumLaunch("software", {}),
    );
    const browser: IAutoMovieCliChromium.IBrowser = {
      version: (): string => "151.0.7922.34",
      newPage: (): never => assert.fail("launching should not open a page"),
      close: async (): Promise<void> => {},
    };
    const launched = await AutoMovieCliCapture.launchChromium({
      backend: "software",
      env: {},
      chromium: { launch: async () => browser },
    });
    assert.equal(launched.browser, browser);
    assert.equal(launched.backend, "swiftshader; Chromium 151.0.7922.34");
  });
});
