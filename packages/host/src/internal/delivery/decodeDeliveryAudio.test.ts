import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieHostFfmpeg } from "../../ffmpeg/AutoMovieHostFfmpeg";
import type { runFfmpeg } from "../ffmpeg/runFfmpeg";
import { PendingAudioBudget } from "./PendingAudioBudget";
import { decodeDeliveryAudio } from "./decodeDeliveryAudio";

/** One sample of quiet audio counts as a silence interval at 8 Hz. */
const SILENCE: IAutoMovieDeliveryContentAudit.IThresholds["silence"] = {
  minimumDuration: { ticks: 1, timeBase: [1, 8] },
  maximumAmplitude: 0.05,
};

/** Two stereo frames of four samples at 8 Hz, from tick -2 (priming). */
const FRAMES: readonly string[] = [
  "[Parsed_ashowinfo_0 @ 0x1] n:0 pts:-2 pts_time:-0.25 fmt:flt channels:2 chlayout:stereo rate:8 nb_samples:4 checksum:00000000",
  "[Parsed_ashowinfo_0 @ 0x1] n:1 pts:2 pts_time:0.25 fmt:flt channels:2 chlayout:stereo rate:8 nb_samples:4 checksum:00000000",
];

describe("decodeDeliveryAudio", () => {
  test("buffers PCM written before the frame log establishes its format and splits log lines across chunks", async () => {
    // Loud for three samples, then quiet: silence starts at sample 3 (tick 1).
    const pcm: Buffer = stereo([0.5, 0.5, 0.5, 0, 0, 0, 0, 0]);
    const log: string = FRAMES.join("\n");
    const run: typeof runFfmpeg = script([
      { stdout: pcm.subarray(0, 20) },
      { stderr: log.slice(0, 50) },
      { stdout: pcm.subarray(20, 40) },
      { stderr: log.slice(50) },
      { stdout: pcm.subarray(40) },
    ]);
    const stream: IAutoMovieDeliveryContentAudit.IStream =
      await decodeDeliveryAudio("ffmpeg", ["-i", "film.mp4"], 3, SILENCE, run, {
        timescale: 8,
        duration: 6,
      });
    assert.deepEqual(stream, {
      success: true,
      index: 3,
      start: { ticks: -2, timeBase: [1, 8] },
      end: { ticks: 4, timeBase: [1, 8] },
      sampleRate: 8,
      continuous: true,
      trailingPadding: 2,
      observations: [
        {
          detector: "silence",
          start: { ticks: 1, timeBase: [1, 8] },
          end: null,
        },
      ],
    });
  });

  test("presents every decoded sample of a loud stream without a container span", async () => {
    const run: typeof runFfmpeg = async (
      _binary,
      _args,
      _accept,
      output,
    ): Promise<string> => {
      output?.stderr?.(FRAMES.join("\n") + "\n");
      output?.stdout?.(stereo(new Array<number>(8).fill(0.5)));
      return "";
    };
    const stream = await decodeDeliveryAudio(
      "/bin/ffmpeg",
      ["-i", "a b.mp4", "pipe:1"],
      0,
      SILENCE,
      run,
      undefined,
    );
    assert.ok(stream.success);
    assert.deepEqual(stream.observations, []);
    // Without a container span every decoded sample is presented.
    assert.equal(stream.trailingPadding, undefined);
    assert.deepEqual(stream.end, { ticks: 6, timeBase: [1, 8] });
  });

  test("reports a decode whose log never names a sample format", async () => {
    const run: typeof runFfmpeg = script([
      { stderr: "Stream mapping:\n" },
      { stdout: stereo([0]) },
    ]);
    assert.deepEqual(
      await decodeDeliveryAudio("ffmpeg", [], 0, SILENCE, run, undefined),
      {
        success: false,
        type: "uncovered",
        reason: "No decoded audio sample format was established",
      },
    );
  });

  test("refuses more PCM ahead of the frame log than the memory budget", async () => {
    const run: typeof runFfmpeg = script([
      { stdout: Buffer.alloc(16) },
      { stdout: Buffer.alloc(1) },
    ]);
    assert.deepEqual(
      await decodeDeliveryAudio("ffmpeg", [], 0, SILENCE, run, undefined, undefined, new PendingAudioBudget(16)),
      {
        success: false,
        type: "uncovered",
        reason:
          "FFmpeg wrote 17 bytes of sound without naming its sample format; at most 16 bytes are kept in memory",
      },
    );
  });

  for (const count of [8, 16])
    test(`shares one PCM allowance among ${count} concurrent tracks`, async () => {
      const pcm = stereo(new Array<number>(8).fill(0.5));
      const budget = new PendingAudioBudget(count * pcm.length);
      const waiting = Array.from({ length: count }, () => {
        let release!: () => void;
        const promise = new Promise<void>((resolve): void => {
          release = resolve;
        });
        return { promise, release };
      });
      const run = (index: number): typeof runFfmpeg =>
        async (_binary, _args, _accept, output): Promise<string> => {
          output?.stdout?.(pcm);
          await waiting[index]!.promise;
          if (index === 0) throw new Error("broken log");
          output?.stderr?.(FRAMES.join("\n") + "\n");
          return "";
        };
      const tracks = waiting.map((_, i) =>
        decodeDeliveryAudio("ffmpeg", [], i, SILENCE, run(i), undefined, undefined, budget));
      const extra = () => decodeDeliveryAudio("ffmpeg", [], count, SILENCE, script([
        { stdout: pcm }, { stderr: FRAMES.join("\n") },
      ]), undefined, undefined, budget);
      assert.deepEqual(await extra(), {
        success: false,
        type: "uncovered",
        reason: `FFmpeg wrote ${(count + 1) * pcm.length} bytes of sound without naming its sample format; at most ${count * pcm.length} bytes are kept in memory`,
      });
      for (let i = count - 1; i >= 0; --i) {
        waiting[i]!.release();
        const result = await tracks[i]!;
        if (i === 0)
          assert.deepEqual(result, { success: false, type: "uncovered", reason: "broken log" });
        else {
          assert.ok(result.success);
          assert.equal(result.index, i);
        }
        assert.ok((await extra()).success);
      }
      budget.reserve(count * pcm.length);
      budget.release(count * pcm.length);
    });

  test("reports the runner's failure as the reason the audio is uncovered", async () => {
    const run: typeof runFfmpeg = async (): Promise<string> => {
      throw new Error("ffmpeg exited with 1");
    };
    assert.deepEqual(
      await decodeDeliveryAudio("ffmpeg", [], 0, SILENCE, run, undefined),
      {
        success: false,
        type: "uncovered",
        reason: "ffmpeg exited with 1",
      },
    );
  });
});

/** Interleaved stereo f32le PCM with both channels at each amplitude. */
function stereo(amplitudes: readonly number[]): Buffer {
  const bytes: Buffer = Buffer.alloc(amplitudes.length * 8);
  for (const [index, amplitude] of amplitudes.entries()) {
    bytes.writeFloatLE(amplitude, index * 8);
    bytes.writeFloatLE(amplitude, index * 8 + 4);
  }
  return bytes;
}

/** A runner that writes the given chunks in order, as a decode would. */
function script(
  chunks: readonly ({ stdout: Buffer } | { stderr: string })[],
): typeof runFfmpeg {
  return async (
    _binary: string,
    _args: readonly string[],
    _accept?: (code: number | null) => boolean,
    output?: AutoMovieHostFfmpeg.IOutput,
  ): Promise<string> => {
    for (const chunk of chunks)
      if ("stdout" in chunk) output?.stdout?.(chunk.stdout);
      else output?.stderr?.(chunk.stderr);
    return "";
  };
}
