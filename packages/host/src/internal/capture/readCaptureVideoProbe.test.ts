import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieHostCapture } from "../../capture/AutoMovieHostCapture";
import { readCaptureVideoProbe } from "./readCaptureVideoProbe";

describe("readCaptureVideoProbe", () => {
  const input: string =
    "  Duration: 00:00:00.33, start: 0.000000, bitrate: 53 kb/s\n" +
    "  Stream #0:0: Audio: aac, 44100 Hz\n" +
    "  Stream #0:2[0x3](und): Video: h264, yuv420p, 32x32, 23.98 fps, 23.98 tbr\n" +
    "  Stream #0:3: Video: h264, yuv420p, 64x64, 30 fps, 30 tbr\n";
  const showinfo: string =
    "[Parsed_showinfo_0 @ trace] config in time_base: 1/24000, frame_rate: ";

  test("reads the first video stream and prefers its rational filter rate", () => {
    const probe: AutoMovieHostCapture.IVideoProbe = readCaptureVideoProbe(
      input + showinfo + "24000/1001",
    );
    assert.equal(probe.streamIndex, 2);
    assert.equal(probe.width, 32);
    assert.equal(probe.height, 32);
    assert.ok(Math.abs(probe.durationSeconds - 0.33) <= 1e-12);
    assert.ok(Math.abs(probe.fps - 24000 / 1001) <= 1e-12);
  });

  test("reads a raster of any size beside a codec tag", () => {
    for (const [width, height] of [
      [8, 8],
      [131072, 4],
    ]) {
      const probe: AutoMovieHostCapture.IVideoProbe = readCaptureVideoProbe(
        input.replace(
          "Video: h264, yuv420p, 32x32,",
          `Video: h264 (avc1 / 0x31637661), yuv420p, ${width}x${height} [SAR 1:1 DAR 1:1],`,
        ),
      );
      assert.deepEqual([probe.width, probe.height], [width, height]);
    }
  });

  test("falls back to the banner for an absent filter rate and then to tbr", () => {
    for (const log of [
      input,
      input + showinfo + "0/0",
      input.replace("23.98 fps, ", ""),
    ])
      assert.ok(Math.abs(readCaptureVideoProbe(log).fps - 23.98) <= 1e-12);
  });

  test("refuses a missing duration or missing primary stream geometry", () => {
    const missingDuration: string =
      "Stream #0:1: Video: h264, yuv420p, 48x24, 30 fps, 30 tbr";
    assert.throws(() => readCaptureVideoProbe(missingDuration), /no duration/u);
    assert.throws(
      () =>
        readCaptureVideoProbe("Duration: 00:00:01.00\nStream #0:0: Audio: aac"),
      /no video stream/u,
    );
    assert.throws(
      () =>
        readCaptureVideoProbe(
          "Duration: 00:00:01.00\n" +
            "Stream #0:0: Video: h264, yuv420p, 30 fps, 30 tbr\n" +
            missingDuration,
        ),
      /no size or rate.*Stream #0:0/u,
    );
  });
});
