import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieHostDeliveryReferencePlan } from "../../delivery/IAutoMovieHostDeliveryReferencePlan";
import { deliveryDecodeRecordingFilter } from "../test/cli/deliveryDecodeRecordingFilter";
import { deliveryDecodeRecordings } from "../test/cli/deliveryDecodeRecordings";
import { runDeliveryReferenceDecode } from "./runDeliveryReferenceDecode";

describe("runDeliveryReferenceDecode", () => {
  // Twelve drawn frames at 10 fps; the recording filter used a 0.2 s black and a 0.3 s freeze minimum.
  const expected = { frameCount: 12, frameRate: [10, 1] as const };
  const thresholds: IAutoMovieDeliveryContentAudit.IThresholds = {
    black: { minimumDuration: { ticks: 1, timeBase: [1, 5] }, minimumPictureRatio: 0.98, maximumPixelThreshold: 0.1 },
    frozen: { minimumDuration: { ticks: 3, timeBase: [1, 10] }, maximumMeanDifference: 0.001 },
    silence: { minimumDuration: { ticks: 1, timeBase: [1, 5] }, maximumAmplitude: 0.001 },
  };
  const plan: IAutoMovieHostDeliveryReferencePlan = {
    picture: "src-plain/frame_%05d.png",
    audio: [],
  };

  test("decodes the drawn pictures on the film's clock and reports no soundtrack", async () => {
    const calls: (readonly string[])[] = [];
    const reference = await runDeliveryReferenceDecode("ffmpeg", plan, expected, thresholds, async (_binary, args) => {
      calls.push(args);
      return deliveryDecodeRecordings.sourcePlain;
    });
    assert.equal(calls.length, 1);
    assert.deepEqual(calls[0]!.slice(7, 11), ["-framerate", "10/1", "-i", "src-plain/frame_%05d.png"]);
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
      audio: [],
    });
  });

  test("cuts each sound track at the film's length, in the plan's order", async () => {
    const calls: (readonly string[])[] = [];
    const { audio } = await runDeliveryReferenceDecode("ffmpeg", { ...plan, audio: [{ source: "voice.wav", role: "mix" }, { source: "effects.wav" }], soundFormat: { sampleRate: 48_000, channels: 2 } }, expected, thresholds, async (_binary, args) => {
      calls.push(args);
      return deliveryDecodeRecordings.sourcePlain;
    });
    const sounds: (readonly string[])[] = calls.slice(1);
    assert.equal(audio.length, 2);
    assert.deepEqual(sounds.map((args) => args[args.indexOf("-i") + 1]), ["voice.wav", "effects.wav"]);
    // 12 frames at 10 fps are 1.2 s, 57,600 samples at 48 kHz.
    for (const args of sounds)
      assert.match(args[args.indexOf("-af") + 1]!, /apad=whole_len=57600,atrim=end_sample=57600,/u);
  });

  test("leaves the picture uncovered with the reason a lost input gives", async () => {
    const lost = await runDeliveryReferenceDecode("ffmpeg", plan, expected, thresholds, async () => {
      throw new Error("The drawn frames were already removed");
    });
    assert.deepEqual(lost, {
      video: { success: false, type: "uncovered", reason: "The drawn frames were already removed" },
      audio: [],
    });
  });
});
