import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { syncBuiltinESMExports } from "node:module";
import { setImmediate } from "node:timers/promises";
import { afterEach, beforeEach, test, vi } from "vitest";

import type { AutoMovieHostFfmpeg } from "../../ffmpeg/AutoMovieHostFfmpeg";
import { writeMp4Box } from "../test/mp4/writeMp4Box";
import { writeMp4Movie } from "../test/mp4/writeMp4Movie";
import { auditAlphaSamples } from "../render/auditAlphaSamples";
import { writeMp4Track } from "../test/mp4/writeMp4Track";
import { decodeDelivery } from "./decodeDelivery";
import { prepareMp4File } from "./mp4/prepareMp4File";

const expected = { frameRate: [30_000, 1001] as const, frameCount: 1 };
const minimumDuration = { ticks: 1, timeBase: [1, 8_000] as const };
const thresholds: IAutoMovieDeliveryContentAudit.IThresholds = {
  black: { minimumDuration, minimumPictureRatio: 0.98, maximumPixelThreshold: 0.1 },
  frozen: { minimumDuration, maximumMeanDifference: 0.001 },
  silence: { minimumDuration, maximumAmplitude: 0.05 },
};
const file: string = "memory\0delivery.mp4";
let data: Buffer;
let opened: number;
let closed: number;
const starts: string[] = [];
const ends: string[] = [];

function movie(duration: number): Buffer {
  return writeMp4Box("moov", writeMp4Movie(
    8000,
    writeMp4Track({ handler: "vide", timescale: 30_000, times: [[1, 1001]] }),
    writeMp4Track({ handler: "soun", timescale: 8000, times: [[1, duration]], name: "mix", language: "eng" }),
    writeMp4Track({ handler: "soun", timescale: 8000, times: [[1, 5]], name: "dialogue", language: "kor" }),
  ));
}

test("reads the boxes of a finished file once for all of its checks", async () => {
  const boxes = prepareMp4File(file);
  assert.equal(opened, 0);
  const result = await decodeDelivery("ffmpeg", file, expected, thresholds, runner("both"), undefined, undefined, boxes);
  assert.deepEqual(result.audio.map(evidence), [mix, dialogue]);
  const checked = await auditAlphaSamples({ path: file, digests: [], boxes });
  assert.deepEqual(checked.map(({ field }) => field), ["track", "sampleCount"]);
  assert.deepEqual([opened, closed], [1, 1]);
});

/** Open the movie in memory. */
async function open(path: string, flags: string) {
  assert.equal(path, file);
  assert.equal(flags, "r");
  // A second concurrent read would overtake the first one.
  if (++opened === 1) await setImmediate();
  return {
    stat: async () => ({ size: data.length }),
    read: async (buffer: Buffer, offset: number, size: number, position: number) => ({
      bytesRead: data.copy(buffer, offset, position, position + size),
    }),
    close: async () => { ++closed; },
  };
}

beforeEach(() => {
  opened = closed = starts.length = ends.length = 0;
  data = movie(6);
  vi.spyOn(fs, "open").mockImplementation(open as never);
  syncBuiltinESMExports();
});

afterEach(() => {
  vi.restoreAllMocks();
  syncBuiltinESMExports();
});

function runner(mode: "both" | "video" | "partial" | "refused"): AutoMovieHostFfmpeg.IRun {
  return async (_binary, args, _accept, output) => {
    const map: string = args[args.indexOf("-map") + 1]!;
    if (map === "0:v:0") {
      output!.stderr!([
        "Input #0, mov,mp4, from 'delivery.mp4':",
        "  Stream #0:0: Video: h264",
        ...(mode === "video" ? [] : ["  Stream #0:1: Audio: aac", "  Stream #0:2: Audio: aac"]),
        "Stream mapping:",
        "[Parsed_showinfo_0 @ abc] config in time_base: 1/30000, frame_rate: 30000/1001",
        "[Parsed_showinfo_0 @ abc] n: 0 pts: 0 pts_time:0 duration: 1001 duration_time:0.0333667 fmt:yuv420p",
      ].join("\n"));
      return "";
    }
    starts.push(map);
    if (map === "0:a:0") await setImmediate();
    ends.push(map);
    if (mode === "refused" && map === "0:a:1") throw new Error("Decoder refused track");
    output?.stderr?.("[Parsed_ashowinfo_1 @ abc] n:0 pts:0 pts_time:0 fmt:flt channels:2 chlayout:stereo rate:8000 nb_samples:6 checksum:00\n");
    output?.stdout?.(Buffer.alloc(mode === "partial" && map === "0:a:1" ? 47 : 48, map === "0:a:1" ? 0 : 0x3f));
    return "";
  };
}

const mix = [1, "mix", "eng", { ticks: 6, timeBase: [1, 8000] }, []];
const dialogue = [2, "dialogue", "kor", { ticks: 5, timeBase: [1, 8000] }, [
  { detector: "silence", start: { ticks: 0, timeBase: [1, 8000] }, end: null },
]];

function evidence(stream: IAutoMovieDeliveryContentAudit.IStream) {
  return stream.success
    ? [stream.index, stream.role, stream.language, stream.end, stream.observations]
    : stream;
}

test("Preserve proof bytes and completed films through independent detector failure", async () => {
  const original: Buffer[] = [];
  const received: number[][] = [];
  const run: AutoMovieHostFfmpeg.IRun = async (binary, args, accept, output) =>
    runner("both")(binary, args, accept, {
      ...output,
      stdout(chunk) {
        original.push(chunk);
        output!.stdout!(chunk);
      },
    });
  const result = await decodeDelivery("ffmpeg", file, expected, thresholds, run, () => {
    let frames = 0;
    return {
      push(samples) {
        assert.ok(samples instanceof Float32Array);
        frames += samples.length / 2;
        received.push([...samples]);
        samples.fill(0.75);
      },
      measure: () => ({ integratedLufs: -20, truePeakDbtp: -3, sampleFrames: frames }),
    };
  });
  assert.deepEqual(ends, ["0:a:1", "0:a:0"]);
  assert.deepEqual(original, [Buffer.alloc(48), Buffer.alloc(48, 0x3f)]);
  assert.deepEqual(received, [
    new Array(10).fill(0), new Array(12).fill(Buffer.alloc(4, 0x3f).readFloatLE()),
  ]);
  assert.deepEqual(result.audio.map(evidence), [mix, dialogue]);
});

test("starts listed tracks in order from one header and preserves reverse completions", async () => {
  for (const duration of [6, 4]) {
    data = movie(duration);
    starts.length = ends.length = 0;
    const result = await decodeDelivery("ffmpeg", file, expected, thresholds, runner("both"));
    assert.deepEqual(starts, ["0:a:0", "0:a:1"]);
    assert.deepEqual(ends, ["0:a:1", "0:a:0"]);
    assert.ok(result.video.success);
    assert.deepEqual(result.video.end, { ticks: 1001, timeBase: [1, 30_000] });
    assert.deepEqual(result.audio.map(evidence), [
      [1, "mix", "eng", { ticks: duration, timeBase: [1, 8000] }, []],
      dialogue,
    ]);
  }
  assert.deepEqual([opened, closed], [2, 2]);
});

test("skips audio setup for video alone and leaves an invalid track in place", async () => {
  const video = await decodeDelivery("ffmpeg", file, expected, thresholds, runner("video"));
  assert.deepEqual([video.video.success, video.audio, opened, closed], [true, [], 0, 0]);
  data = movie(0);
  const result = await decodeDelivery("ffmpeg", file, expected, thresholds, runner("both"));
  assert.deepEqual(result.audio.map(evidence), [
    { success: false, type: "uncovered", reason: "The audio track presents no sound" },
    dialogue,
  ]);
  assert.deepEqual([starts, opened, closed], [["0:a:1"], 1, 1]);
});

test("keeps the valid track beside a rejected decoder or partial PCM", async () => {
  for (const mode of ["refused", "partial"] as const) {
    const result = await decodeDelivery("ffmpeg", file, expected, thresholds, runner(mode));
    assert.ok(result.video.success);
    assert.deepEqual(result.audio.map(evidence), [
      mix,
      {
        success: false,
        type: "uncovered",
        reason: mode === "refused" ? "Decoder refused track" : "Decoded audio samples and frame evidence do not agree",
      },
    ]);
  }
  assert.deepEqual([opened, closed], [2, 2]);
});

test("waits for the other track when a loudness meter fails at completion", async () => {
  const result = await decodeDelivery("ffmpeg", file, expected, thresholds, runner("both"), () => {
    let frames: number = 0;
    return {
      push(samples) { frames += samples.length / 2; },
      measure() {
        if (frames === 5) throw new Error("Meter failed");
        return { integratedLufs: -20, truePeakDbtp: -3, sampleFrames: frames };
      },
    };
  });
  assert.deepEqual(ends, ["0:a:1", "0:a:0"]);
  assert.ok(result.video.success);
  assert.deepEqual(result.audio.map(evidence), [
    mix,
    { success: false, type: "uncovered", reason: "Meter failed" },
  ]);
});

test("reports a missing movie on both streams after one read without decoding", async () => {
  data = Buffer.alloc(0);
  const result = await decodeDelivery("ffmpeg", file, expected, thresholds, runner("both"));
  const failure = { success: false, type: "uncovered", reason: "The delivery has no MP4 movie box" };
  assert.ok(result.video.success);
  assert.deepEqual(result.audio, [failure, failure]);
  assert.deepEqual([starts, opened, closed], [[], 1, 1]);
});
