import type { IAutoMovieDeliveryFormat } from "@automovie/interface";
import { AutoMovieRenderDelivery, AutoMovieRenderVideo } from "@automovie/render";
import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import { writeDeliveryMp4Header } from "../test/cli/writeDeliveryMp4Header";
import type { IDeliveryProfileFinding } from "./IDeliveryProfileFinding";
import { auditDeliveryFormat } from "./auditDeliveryFormat";

const HEVC: string =
  "Video: hevc (Main 10) (hvc1 / 0x31637668), yuv420p10le(tv, bt2020nc/bt2020/smpte2084), 64x48, 24 fps";
const AAC: string = "Audio: aac (LC) (mp4a / 0x6134706D), 48000 Hz, stereo, fltp, 192 kb/s";

/** 48 frames at 24 fps, and two seconds of sound with part of an AAC packet more. */
const VIDEO = {
  timescale: 24,
  frames: 48,
  delta: 1,
  movieDuration: 48,
  width: 64,
  height: 48,
};
const SOUND = {
  timescale: 48_000,
  samples: [[94, 1024]] as const,
  aac: { objectType: 2, sampleRate: 48_000, channels: 2 },
};

describe("auditDeliveryFormat", () => {
  test("accepts a file that holds its order", async () => {
    assert.deepEqual(await audit({ streams: [HEVC] }), []);
    assert.deepEqual(await audit({ streams: [HEVC, AAC], sound: true }), []);
  });

  test("names each fact that differs, and each missing stream", async () => {
    assert.deepEqual(
      await audit({
        streams: [HEVC.replace("yuv420p10le", "yuv420p").replace("smpte2084", "bt709")],
        video: { ...VIDEO, frames: 47 },
      }),
      [
        {
          media: "video",
          field: "pixelFormat",
          expected: "yuv420p10le",
          observed: "yuv420p",
        },
        {
          media: "video",
          field: "colour.transfer",
          expected: "smpte2084",
          observed: "bt709",
        },
        {
          media: "video",
          field: "duration",
          expected: "2 s (48 frames)",
          observed: `${47 / 24} s (47 frames)`,
        },
      ],
    );
    assert.deepEqual(await audit({ streams: [HEVC], ordered: true }), [
      { media: "audio", field: "track", expected: "aac", observed: "no stream" },
    ]);
    // A picture that appears a frame late.
    assert.deepEqual(
      (
        await audit({
          streams: [HEVC],
          video: { ...VIDEO, offsets: Array.from({ length: 48 }, (): number => 1) },
        })
      ).map(({ field }: IDeliveryProfileFinding): string => field),
      ["start"],
    );
  });

  test("reports a file that cannot be read as one probe finding", async () => {
    for (const streams of [[], [HEVC, AAC]]) {
      const findings: IDeliveryProfileFinding[] = await audit({ streams });
      assert.deepEqual(
        findings.map(({ field }: IDeliveryProfileFinding): string => field),
        ["probe"],
      );
    }
  });

  test("starts FFmpeg only when no earlier log lists the streams", async () => {
    for (const listed of [false, true]) {
      let runs: number = 0;
      assert.deepEqual(await audit({ streams: [HEVC, AAC], sound: true, listed, ran: () => { ++runs; } }), []);
      assert.equal(runs, listed ? 0 : 1);
    }
  });
});

/** Audit a file whose boxes and FFmpeg listing are given apart. */
async function audit({
  streams,
  video = VIDEO,
  sound = false,
  ordered = sound,
  listed = false,
  ran,
}: {
  streams: readonly string[];
  video?: typeof VIDEO & { offsets?: readonly number[] };
  sound?: boolean;
  ordered?: boolean;

  /** Whether an earlier run logged the streams. */
  listed?: boolean;

  /** Hears each run of FFmpeg. */
  ran?: () => void;
}): Promise<IDeliveryProfileFinding[]> {
  const log: string = [
    "Input #0, mov,mp4,m4a,3gp,3g2,mj2, from 'film.mp4':",
    ...streams.map(
      (stream: string, index: number): string =>
        `  Stream #0:${index}[0x${index + 1}](und): ${stream}`,
    ),
    "Stream mapping:",
  ].join("\n");
  const root: string = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-format-"));
  try {
    const file: string = path.join(root, "film.mp4");
    await fs.writeFile(
      file,
      writeDeliveryMp4Header({
        movieTimescale: 24,
        video,
        ...(sound ? SOUND : {}),
      }),
    );
    const format: IAutoMovieDeliveryFormat =
      AutoMovieRenderVideo.DELIVERY_FORMATS["hevc-pq"];
    return await auditDeliveryFormat({
      render: AutoMovieRenderDelivery,
      ffmpeg: "fixture-ffmpeg",
      path: file,
      spec: {
        target: "production",
        toneMapping: "none",
        codec: "h264",
        pixelFormat: "yuv420p",
        crf: 18,
        delivery: format,
        frameFormat: { width: 64, height: 48, fps: 24 },
      },
      frameCount: 48,
      frameRate: { numerator: 24, denominator: 1 },
      audio: ordered ? 1 : 0,
      listing: listed ? log : undefined,
      run: async (): Promise<string> => {
        ran?.();
        return log;
      },
    });
  } finally {
    await fs.rm(root, { recursive: true });
  }
}
