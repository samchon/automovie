import type { IAutoMovieCaptureVideoSource } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readVideoPresentation } from "./readVideoPresentation.ts";

describe("readVideoPresentation", () => {
  const digest: string = "a".repeat(64);
  // The form of FFmpeg 6.1.1.
  const clock: string = [
    "#software: Lavf60.16.100",
    "#tb 0: 1/1000",
    "#media_type 0: video",
    "#codec_id 0: rawvideo",
    "#dimensions 0: 64x48",
    "#sar 0: 1/1",
    "0,       -500,       -500,      100,     4608, 0x2f4ccb35",
    "0,        800,        800,      100,     4608, 0x92b9cca6",
    "",
  ].join("\n");

  test("keeps signed input ticks and maps output rows to the selected input indices", () => {
    const expected: IAutoMovieCaptureVideoSource.IPresentation = {
      success: true,
      fileSha256: digest,
      streamIndex: 2,
      timeBase: [1, 1000],
      frames: [
        { frame: 3, ticks: -500 },
        { frame: 4, ticks: 800 },
      ],
    };
    assert.deepEqual(readVideoPresentation(clock, 2, digest, [3, 4]), expected);
  });

  test("refuses a missing or doubled time base, an incomplete selection and invalid timing rows", () => {
    const cases: readonly [string, readonly number[], RegExp][] = [
      [clock.replace("#tb 0: 1/1000", ""), [3, 4], /do not share one exact/u],
      [clock.replace("1/1000", "0/1000"), [3, 4], /do not share one exact/u],
      [`#tb 0: 1/90\n${clock}`, [3, 4], /do not share one exact/u],
      [clock, [3, 4, 5], /does not cover the complete selection/u],
      [clock, [3], /does not cover the complete selection/u],
      [clock.replace("0,        800", "1,        800"), [3, 4], /invalid presentation ticks/u],
      [clock.replaceAll("800", "NOPTS"), [3, 4], /invalid presentation ticks/u],
    ];
    for (const [input, selected, reason] of cases) {
      const receipt: IAutoMovieCaptureVideoSource.IPresentation =
        readVideoPresentation(input, 2, digest, selected);
      assert.ok(!receipt.success);
      assert.match(receipt.reason, reason);
    }
  });
});
