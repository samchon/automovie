import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { planDeliveryAudioDecode } from "./planDeliveryAudioDecode";
import { planDeliveryDecode } from "./planDeliveryDecode";
import { planDeliveryInput } from "./planDeliveryInput";

const THRESHOLDS: IAutoMovieDeliveryContentAudit.IThresholds = {
  black: {
    minimumDuration: { ticks: 8, timeBase: [1, 25] },
    minimumPictureRatio: 0.98,
    maximumPixelThreshold: 0.12,
  },
  frozen: {
    minimumDuration: { ticks: 25, timeBase: [1, 25] },
    maximumMeanDifference: 0.001,
  },
  silence: {
    minimumDuration: { ticks: 24_000, timeBase: [1, 48_000] },
    maximumAmplitude: 0.01,
  },
};

describe("delivery decode planning", () => {
  test("keeps the input path literal and demuxer options before the input", () => {
    assert.deepEqual(
      planDeliveryInput("scene & credits/frame%06d.png", ["-framerate", "25"]),
      [
        "-hide_banner", "-loglevel", "level+info", "-nostdin", "-nostats", "-xerror", "-copyts",
        "-framerate", "25", "-i", "scene & credits/frame%06d.png",
      ],
    );
  });

  test("selects picture timestamps and starts detecting a freeze before a final frame can qualify", () => {
    const args: string[] = planDeliveryDecode("take.mp4", [30_000, 1001], THRESHOLDS);
    assert.deepEqual(args.slice(7, 13), [
      "-i", "take.mp4", "-map", "0:v:0", "-an", "-vf",
    ]);
    // A 1001/30000-second frame leaves 966633.33 µs of a one-second freeze.
    const filter: string = args[13]!;
    assert.equal(
      filter,
      "showinfo=checksum=0,blackdetect=d=0:pic_th=0.98:pix_th=0.12," +
      "freezedetect=n=0.001:d=966632us,metadata=mode=print",
    );
    assert.deepEqual(args.slice(14), ["-fps_mode", "passthrough", "-f", "null", "-"]);
  });

  test("uses zero detector delay when one frame spans the entire freeze threshold", () => {
    const args: string[] = planDeliveryDecode("take.mp4", [1, 1], THRESHOLDS);
    assert.match(args[args.indexOf("-vf") + 1]!, /freezedetect=n=0\.001:d=0us/u);
  });

  test("selects one audio stream and emits floating PCM with timing diagnostics", () => {
    const args: string[] = planDeliveryAudioDecode("take with sound.mov", 0);
    assert.deepEqual(args.slice(7), [
      "-i", "take with sound.mov", "-map", "0:a:0", "-vn", "-af",
      "aformat=sample_fmts=flt,ashowinfo", "-c:a", "pcm_f32le", "-f", "f32le", "pipe:1",
    ]);
  });
});
