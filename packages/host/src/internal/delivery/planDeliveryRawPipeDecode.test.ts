import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { FFMPEG_LOG_OPTIONS } from "../ffmpeg/FFMPEG_LOG_OPTIONS";
import { planDeliveryRawPipeDecode } from "./planDeliveryRawPipeDecode";

describe("planDeliveryRawPipeDecode", (): void => {
  const THRESHOLDS: IAutoMovieDeliveryContentAudit.IThresholds = {
    black: {
      minimumDuration: { ticks: 1, timeBase: [1, 5] },
      minimumPictureRatio: 0.98,
      maximumPixelThreshold: 0.1,
    },
    frozen: {
      minimumDuration: { ticks: 3, timeBase: [1, 10] },
      maximumMeanDifference: 0.001,
    },
    silence: {
      minimumDuration: { ticks: 1, timeBase: [1, 5] },
      maximumAmplitude: 0.001,
    },
  };

  test("plans rawvideo RGBA pipe:0 with format=rgb24 for opaque films and without it for transparent layers", (): void => {
    const opaque: string[] = planDeliveryRawPipeDecode(
      1280,
      720,
      [24, 1],
      THRESHOLDS,
      true,
    );
    const input: number = FFMPEG_LOG_OPTIONS.length;
    assert.deepEqual(opaque.slice(0, input), FFMPEG_LOG_OPTIONS);
    assert.deepEqual(opaque.slice(input, input + 14), [
      "-nostdin",
      "-nostats",
      "-xerror",
      "-copyts",
      "-f",
      "rawvideo",
      "-pix_fmt",
      "rgba",
      "-video_size",
      "1280x720",
      "-framerate",
      "24",
      "-i",
      "pipe:0",
    ]);
    const opaqueVf: string = opaque[opaque.indexOf("-vf") + 1]!;
    assert.ok(opaqueVf.includes("showinfo=checksum=0,format=rgb24,blackdetect="));

    const transparent: string[] = planDeliveryRawPipeDecode(
      1280,
      720,
      [30000, 1001],
      THRESHOLDS,
      false,
    );
    assert.equal(transparent[transparent.indexOf("-framerate") + 1], "30000/1001");
    const transparentVf: string = transparent[transparent.indexOf("-vf") + 1]!;
    assert.equal(transparentVf.includes("format=rgb24"), false);
  });

  test("plans rawvideo rgba64le pipe:0 with format=rgb48le for deep opaque films and without it for deep transparent streams", (): void => {
    const deepOpaque: string[] = planDeliveryRawPipeDecode(
      1280,
      720,
      [24, 1],
      THRESHOLDS,
      true,
      true,
    );
    assert.equal(deepOpaque[deepOpaque.indexOf("-pix_fmt") + 1], "rgba64le");
    const deepOpaqueVf: string = deepOpaque[deepOpaque.indexOf("-vf") + 1]!;
    assert.ok(deepOpaqueVf.includes("showinfo=checksum=0,format=rgb48le,blackdetect="));
    assert.equal(deepOpaqueVf.includes("format=rgb24"), false);

    const deepTransparent: string[] = planDeliveryRawPipeDecode(
      1280,
      720,
      [24, 1],
      THRESHOLDS,
      false,
      true,
    );
    assert.equal(
      deepTransparent[deepTransparent.indexOf("-pix_fmt") + 1],
      "rgba64le",
    );
    const deepTransparentVf: string =
      deepTransparent[deepTransparent.indexOf("-vf") + 1]!;
    assert.equal(deepTransparentVf.includes("format=rgb48le"), false);
    assert.equal(deepTransparentVf.includes("format=rgb24"), false);
  });
});
