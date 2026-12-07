import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { runFfmpeg } from "../ffmpeg/runFfmpeg";
import { runDeliverySourceAudioDecode } from "./runDeliverySourceAudioDecode";

const SILENCE: IAutoMovieDeliveryContentAudit.IThresholds["silence"] = {
  minimumDuration: { ticks: 1, timeBase: [1, 10] },
  maximumAmplitude: 0.05,
};

describe("runDeliverySourceAudioDecode", () => {
  test("pads and cuts the soundtrack inside the filter graph at the encoder's duration in 48 kHz samples", async () => {
    const calls: (readonly string[])[] = [];
    const run: typeof runFfmpeg = async (_binary, args): Promise<string> => {
      calls.push(args);
      throw new Error("stop");
    };
    // 0.75 s and 0.0000104 s (0.4992 samples, rounded to 0) and 0.0000105 s
    // (0.504 samples, rounded to 1).
    await runDeliverySourceAudioDecode("ffmpeg", "voice track.wav", "0.75", SILENCE, run);
    await runDeliverySourceAudioDecode("ffmpeg", "voice track.wav", "0.0000105", SILENCE, run);
    const [whole, single] = calls as [readonly string[], readonly string[]];
    assert.equal(
      whole[whole.indexOf("-af") + 1],
      "aresample=48000,aformat=sample_fmts=flt:channel_layouts=stereo," +
        "apad=whole_len=36000,atrim=end_sample=36000,ashowinfo",
    );
    assert.match(single[single.indexOf("-af") + 1]!, /apad=whole_len=1,atrim=end_sample=1,/u);
  });

  test("refuses a duration that rounds to no sample without running FFmpeg", async () => {
    let runs: number = 0;
    const run: typeof runFfmpeg = async (): Promise<string> => {
      runs += 1;
      return "";
    };
    for (const seconds of ["0", "0.0000104"])
      assert.deepEqual(
        await runDeliverySourceAudioDecode("ffmpeg", "a.wav", seconds, SILENCE, run),
        {
          success: false,
          type: "uncovered",
          reason: "The encoder's soundtrack duration is not a positive sample count",
        },
      );
    assert.equal(runs, 0);
  });

  test("refuses a duration outside the number spelling Render writes without running FFmpeg", async () => {
    let runs: number = 0;
    const run: typeof runFfmpeg = async (): Promise<string> => {
      runs += 1;
      return "";
    };
    // FFmpeg would read some of these, but Number reads none as the same span.
    for (const seconds of ["00:00:01", "1s", "", "-1", "abc", " 1", "0x10"])
      assert.deepEqual(await runDeliverySourceAudioDecode("ffmpeg", "a.wav", seconds, SILENCE, run), {
        success: false,
        type: "uncovered",
        reason: `The encoder's soundtrack duration "${seconds}" is not a decimal number of seconds`,
      });
    assert.equal(runs, 0);
  });

  test("admits the exponent spelling of a short duration", async () => {
    const asked: string[] = [];
    const run: typeof runFfmpeg = async (_binary, args): Promise<string> => {
      asked.push(args[args.indexOf("-af") + 1]!);
      throw new Error("stop");
    };
    // 2.5e-5 s is 1.2 samples at 48 kHz, rounded to 1.
    await runDeliverySourceAudioDecode("ffmpeg", "a.wav", "2.5e-5", SILENCE, run);
    assert.match(asked[0]!, /apad=whole_len=1,atrim=end_sample=1,/u);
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
    const stream = await runDeliverySourceAudioDecode("ffmpeg", "a.wav", "0.0000417", SILENCE, run);
    assert.ok(stream.success);
    assert.equal(stream.index, 0);
    assert.deepEqual(stream.end, { ticks: 2, timeBase: [1, 48_000] });
  });
});
