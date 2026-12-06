import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { deliveryDecodeRecordingFilter } from "../../../../../tooling/test-runner/src/support/cli/deliveryDecodeRecordingFilter";
import { deliveryDecodeRecordings } from "../../../../../tooling/test-runner/src/support/cli/deliveryDecodeRecordings";
import { runDeliveryReferenceDecode } from "./runDeliveryReferenceDecode";

describe("runDeliveryReferenceDecode", () => {
  // Twelve drawn frames at 10 fps; the recording filter used a 0.2 s black and a 0.3 s freeze minimum.
  const expected = { frameCount: 12, frameRate: [10, 1] as const };
  const thresholds: IAutoMovieDeliveryContentAudit.IProps["thresholds"] = {
    black: { minimumDuration: { ticks: 1, timeBase: [1, 5] }, minimumPictureRatio: 0.98, maximumPixelThreshold: 0.1 },
    frozen: { minimumDuration: { ticks: 3, timeBase: [1, 10] }, maximumMeanDifference: 0.001 },
    silence: { minimumDuration: { ticks: 1, timeBase: [1, 5] }, maximumAmplitude: 0.001 },
  };
  const encoder: readonly string[] = [
    "-v", "warning", "-y", "-framerate", "10", "-i", "src-plain/frame_%05d.png",
    "-c:v", "libx264", "-frames:v", "12", "-map", "0:v:0", "-an", "-t", "1.2", "film.mp4",
  ];

  test("decodes the encoder's own picture input on its own clock and reports no soundtrack", async () => {
    const calls: (readonly string[])[] = [];
    const reference = await runDeliveryReferenceDecode("ffmpeg", encoder, expected, thresholds, async (_binary, args) => {
      calls.push(args);
      return deliveryDecodeRecordings.sourcePlain;
    });
    assert.equal(calls.length, 1);
    assert.deepEqual(calls[0]!.slice(5, 9), ["-framerate", "10", "-i", "src-plain/frame_%05d.png"]);
    assert.equal(calls[0]![calls[0]!.indexOf("-vf") + 1], deliveryDecodeRecordingFilter);
    assert.deepEqual(reference, {
      video: {
        success: true,
        index: 0,
        start: { ticks: 0, timeBase: [1, 10] },
        end: { ticks: 12, timeBase: [1, 10] },
        continuous: true,
        observations: [],
      },
      audio: { success: false, type: "missing" },
    });
  });

  test("leaves the picture uncovered with the reason a lost or unnamed input gives", async () => {
    const lost = await runDeliveryReferenceDecode("ffmpeg", encoder, expected, thresholds, async () => {
      throw new Error("The drawn frames were already removed");
    });
    assert.deepEqual(lost, {
      video: { success: false, type: "uncovered", reason: "The drawn frames were already removed" },
      audio: { success: false, type: "missing" },
    });
    const reason: string = "The delivery encoder arguments name no picture input";
    assert.deepEqual(
      await runDeliveryReferenceDecode("ffmpeg", ["-i", "frames.png"], expected, thresholds, async () => assert.fail("decoded")),
      {
        video: { success: false, type: "uncovered", reason },
        audio: { success: false, type: "uncovered", reason },
      },
    );
  });
});
