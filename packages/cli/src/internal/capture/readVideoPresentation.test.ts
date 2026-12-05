import type { IAutoMovieCaptureVideoSource } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { readVideoPresentation } from "./readVideoPresentation.ts";

describe("readVideoPresentation", () => {
  const digest: string = "a".repeat(64);
  const log: string = [
    "Stream mapping:",
    "  Stream #0:2 -> #0:0 (h264 (native) -> png (native))",
    "[Parsed_showinfo_1 @ trace] config in time_base: 1/1000, frame_rate: 10/1",
    "[Parsed_showinfo_1 @ trace] n: 0 pts: -500 pts_time:-0.5",
    "[Parsed_showinfo_1 @ trace] n: 1 pts: 800 pts_time:0.8",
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
    assert.deepEqual(readVideoPresentation(log, 2, digest, [3, 4]), expected);
  });

  test("refuses a different stream, incomplete selection and invalid timing rows", () => {
    const cases: readonly [string, number, readonly number[], RegExp][] = [
      [log, 0, [3, 4], /did not confirm the selected video stream/u],
      [log, 2, [3, 4, 5], /does not cover the complete selection/u],
      [log.replace("n: 1", "n: 3"), 2, [3, 4], /invalid presentation ticks/u],
      [
        log.replace("800 pts_time", "NOPTS pts_time"),
        2,
        [3, 4],
        /invalid presentation ticks/u,
      ],
    ];
    for (const [input, stream, selected, reason] of cases) {
      const receipt: IAutoMovieCaptureVideoSource.IPresentation =
        readVideoPresentation(input, stream, digest, selected);
      assert.ok(!receipt.success);
      assert.match(receipt.reason, reason);
    }
  });
});
