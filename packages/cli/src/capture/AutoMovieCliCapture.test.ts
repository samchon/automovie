import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  AutoMovieCliCapture,
  type AutoMovieCliCaptureBackend,
  type AutoMovieCliCaptureTypes,
  type IAutoMovieCliChromium,
  type IAutoMovieCliChromiumLaunchOptions,
} from "../index.ts";

describe("AutoMovieCliCapture.planChromiumLaunch", () => {
  test("chooses backend flags and recognizes only a nonblank executable override", () => {
    const cases: readonly [
      AutoMovieCliCaptureBackend,
      Readonly<Record<string, string>>,
      AutoMovieCliCaptureTypes.ChromiumLaunchPlan,
    ][] = [
      [
        "software",
        {},
        { name: "swiftshader", args: ["--use-gl=angle", "--use-angle=swiftshader"] },
      ],
      [
        "gpu",
        { CHROME_PATH: " " },
        {
          name: "gpu",
          args: ["--use-gl=angle", "--use-angle=default", "--ignore-gpu-blocklist"],
        },
      ],
      [
        "software",
        { CHROME_PATH: " C:/chrome/chrome.exe " },
        {
          name: "swiftshader",
          args: ["--use-gl=angle", "--use-angle=swiftshader"],
          executablePath: "C:/chrome/chrome.exe",
        },
      ],
    ];
    for (const [backend, env, expected] of cases)
      assert.deepEqual(AutoMovieCliCapture.planChromiumLaunch(backend, env), expected);
  });
});

describe("AutoMovieCliCapture.launchChromium", () => {
  test("launches headless and reports the browser version", async () => {
    const browser: IAutoMovieCliChromium.IBrowser = {
      version: (): string => "151.0.7922.34",
      newPage: (): never => assert.fail("launching should not open a page"),
      close: async (): Promise<void> => {},
    };
    const launched: AutoMovieCliCaptureTypes.ChromiumLaunch =
      await AutoMovieCliCapture.launchChromium({
        backend: "software",
        env: {},
        chromium: {
          launch: async (
            options: IAutoMovieCliChromiumLaunchOptions,
          ): Promise<IAutoMovieCliChromium.IBrowser> => {
            assert.deepEqual(options, {
              headless: true,
              args: ["--use-gl=angle", "--use-angle=swiftshader"],
            });
            return browser;
          },
        },
      });
    assert.equal(launched.browser, browser);
    assert.equal(launched.backend, "swiftshader; Chromium 151.0.7922.34");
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
        AutoMovieCliCapture.launchChromium({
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
          error.message.includes("playwright-core install") === installationHint,
      );
  });
});

describe("AutoMovieCliCapture.readHostOptions", () => {
  const digest: string = "a".repeat(64);

  test("assigns distinct view defaults to drawn and decoded retained frames", () => {
    const cases: readonly [
      ReadonlyArray<readonly [string, string]>,
      AutoMovieCliCaptureTypes.IRetainedQuery,
    ][] = [
      [
        [
          ["retained", "record.json"], ["record-sha256", digest], ["frames", "143:146"],
          ["subject", "fixture"], ["projection-key", "key"],
        ],
        {
          record: "record.json",
          recordSha256: digest,
          subject: "fixture",
          view: "film",
          pass: "beauty",
          fromFrame: 143,
          endFrame: 146,
          source: { type: "drawn", projectionKey: "key" },
        },
      ],
      [
        [
          ["retained", "record.json"], ["record-sha256", digest], ["frames", "0:2"],
          ["subject", "clip"], ["video-sha256", digest], ["stream", "1"], ["limit", "2"],
        ],
        {
          record: "record.json",
          recordSha256: digest,
          subject: "clip",
          view: "file",
          pass: "beauty",
          fromFrame: 0,
          endFrame: 2,
          limit: 2,
          source: { type: "video", fileSha256: digest, streamIndex: 1 },
        },
      ],
    ];
    for (const [options, expected] of cases)
      assert.deepEqual(
        AutoMovieCliCapture.readHostOptions(new Map(options)).retained,
        expected,
      );
  });

  test("keeps the review rate rational and retains the decisive frame intervals", () => {
    const result: AutoMovieCliCaptureTypes.HostOptions =
      AutoMovieCliCapture.readHostOptions(new Map([
        ["review-rate", "30000/1001"],
        ["review-frames", "0:299"],
        ["decisive", "143:145,200:201"],
      ]));
    const expected: AutoMovieCliCaptureTypes.IReviewQuery = {
      frameRate: [30000, 1001],
      frames: [0, 299],
      decisive: [[143, 145], [200, 201]],
    };
    assert.deepEqual(result.review, expected);
  });

  test("rejects incomplete lookups, fractional indices and incompatible read modes", () => {
    const drawn: ReadonlyArray<readonly [string, string]> = [
      ["retained", "r.json"], ["subject", "s"], ["projection-key", "k"], ["frames", "0:1"],
    ];
    const review: ReadonlyArray<readonly [string, string]> = [
      ["review-rate", "24"], ["review-frames", "0:23"],
    ];
    const cases: readonly [
      ReadonlyArray<readonly [string, string]>,
      RegExp,
    ][] = [
      [drawn, /needs --record-sha256/u],
      [
        [...drawn, ["record-sha256", digest], ["frames", "0.5:1"]],
        /--frames .* is not a whole number/u,
      ],
      [
        [
          ["retained", "r.json"], ["record-sha256", digest], ["frames", "0:1"],
          ["subject", "s"], ["video-sha256", digest],
        ],
        /--video-sha256 and --stream go together/u,
      ],
      [[["module", "scene.ts"], ...review], /read no --module or --file/u],
      [[...drawn, ["record-sha256", digest], ...review], /not both/u],
    ];
    for (const [options, reason] of cases)
      assert.throws(
        () => AutoMovieCliCapture.readHostOptions(new Map(options)),
        reason,
      );
  });
});

describe("AutoMovieCliCapture.readVideoProbe", () => {
  const input: string =
    "  Duration: 00:00:00.33, start: 0.000000, bitrate: 53 kb/s\n" +
    "  Stream #0:0: Audio: aac, 44100 Hz\n" +
    "  Stream #0:2[0x3](und): Video: h264, yuv420p, 32x32, 23.98 fps, 23.98 tbr\n" +
    "  Stream #0:3: Video: h264, yuv420p, 64x64, 30 fps, 30 tbr\n";
  const showinfo: string =
    "[Parsed_showinfo_0 @ trace] config in time_base: 1/24000, frame_rate: ";

  test("reads the first video stream and prefers its rational filter rate", () => {
    const probe: AutoMovieCliCaptureTypes.VideoProbe =
      AutoMovieCliCapture.readVideoProbe(input + showinfo + "24000/1001");
    assert.equal(probe.streamIndex, 2);
    assert.equal(probe.width, 32);
    assert.equal(probe.height, 32);
    assert.ok(Math.abs(probe.durationSeconds - 0.33) <= 1e-12);
    assert.ok(Math.abs(probe.fps - 24000 / 1001) <= 1e-12);
  });

  test("falls back to the banner for an absent filter rate and then to tbr", () => {
    for (const log of [
      input,
      input + showinfo + "0/0",
      input.replace("23.98 fps, ", ""),
    ])
      assert.ok(Math.abs(AutoMovieCliCapture.readVideoProbe(log).fps - 23.98) <= 1e-12);
  });
});
