import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { AutoMovieCliCaptureBackend } from "../../capture/AutoMovieCliCaptureBackend";
import type { AutoMovieCliCaptureTypes } from "../../capture/AutoMovieCliCaptureTypes";
import { planCaptureChromiumLaunch } from "./planCaptureChromiumLaunch";

describe("planCaptureChromiumLaunch", () => {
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
      assert.deepEqual(planCaptureChromiumLaunch(backend, env), expected);
  });
});
