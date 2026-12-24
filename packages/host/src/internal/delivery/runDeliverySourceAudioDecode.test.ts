import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { runFfmpeg } from "../ffmpeg/runFfmpeg";
import type { IDeliverySoundFormat } from "./IDeliverySoundFormat";
import { runDeliverySourceAudioDecode } from "./runDeliverySourceAudioDecode";

const SILENCE: IAutoMovieDeliveryContentAudit.IThresholds["silence"] = {
  minimumDuration: { ticks: 1, timeBase: [1, 10] },
  maximumAmplitude: 0.05,
};

/** The format an encoder wrote in these cases. */
const STEREO: IDeliverySoundFormat = { sampleRate: 48_000, channels: 2 };

describe("runDeliverySourceAudioDecode", () => {
  test("converts the soundtrack to the encoder's format or keeps its own", async () => {
    const filters: string[] = [];
    const run: typeof runFfmpeg = async (_binary, args): Promise<string> => {
      filters.push(args[args.indexOf("-af") + 1]!);
      throw new Error("stop");
    };
    const surround: IDeliverySoundFormat = { sampleRate: 44_100, channels: 6 };
    await runDeliverySourceAudioDecode("ffmpeg", "a.wav", 0.5, surround, SILENCE, run);
    await runDeliverySourceAudioDecode("ffmpeg", "a.wav", 0.5, null, SILENCE, run);
    assert.deepEqual(filters, [
      "aresample=44100,aformat=sample_fmts=flt:channel_layouts=6c," +
        "apad=whole_len=22050,atrim=end_sample=22050,ashowinfo",
      "aformat=sample_fmts=flt,apad=whole_dur=0.500000,atrim=end=0.500000,ashowinfo",
    ]);
  });

  test("pads and cuts the soundtrack inside the filter graph at the encoder's duration in its samples", async () => {
    const calls: (readonly string[])[] = [];
    const run: typeof runFfmpeg = async (_binary, args): Promise<string> => {
      calls.push(args);
      throw new Error("stop");
    };
    // 0.75 s and 0.0000104 s (0.4992 samples, rounded to 0) and 0.0000105 s
    // (0.504 samples, rounded to 1).
    await runDeliverySourceAudioDecode("ffmpeg", "voice track.wav", 0.75, STEREO, SILENCE, run);
    await runDeliverySourceAudioDecode("ffmpeg", "voice track.wav", 0.0000105, STEREO, SILENCE, run);
    const [whole, single] = calls as [readonly string[], readonly string[]];
    assert.equal(
      whole[whole.indexOf("-af") + 1],
      "aresample=48000,aformat=sample_fmts=flt:channel_layouts=2c," +
        "apad=whole_len=36000,atrim=end_sample=36000,ashowinfo",
    );
    assert.match(single[single.indexOf("-af") + 1]!, /apad=whole_len=1,atrim=end_sample=1,/u);
  });

  test("refuses a duration that is no positive sample count without running FFmpeg", async () => {
    let runs: number = 0;
    const run: typeof runFfmpeg = async (): Promise<string> => {
      runs += 1;
      return "";
    };
    for (const seconds of [0, 0.0000104, -1, NaN, Infinity])
      assert.deepEqual(
        await runDeliverySourceAudioDecode("ffmpeg", "a.wav", seconds, STEREO, SILENCE, run),
        {
          success: false,
          type: "uncovered",
          reason: "The encoder's soundtrack duration is not a positive sample count",
        },
      );
    assert.equal(runs, 0);
  });

  test("reports source evidence as stream zero", async () => {
    const run: typeof runFfmpeg = async (_binary, _args, _accept, output): Promise<string> => {
      output?.stderr?.(
        "[Parsed_ashowinfo_4 @ 0x1] n:0 pts:0 pts_time:0 fmt:flt channels:2 chlayout:stereo rate:48000 nb_samples:2 checksum:00000000\n",
      );
      const pcm: Buffer = Buffer.alloc(16);
      pcm.fill(0);
      output?.stdout?.(pcm);
      return "";
    };
    const stream = await runDeliverySourceAudioDecode("ffmpeg", "a.wav", 0.0000417, STEREO, SILENCE, run);
    assert.ok(stream.success);
    assert.equal(stream.index, 0);
    assert.deepEqual(stream.end, { ticks: 2, timeBase: [1, 48_000] });
  });
});
