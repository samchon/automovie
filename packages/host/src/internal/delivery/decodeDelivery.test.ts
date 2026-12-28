import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";
import { AutoMovieRenderDelivery } from "@automovie/render";
import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import { deliveryDecodeRecordingFilter } from "../test/cli/deliveryDecodeRecordingFilter";
import { deliveryDecodeRecordings } from "../test/cli/deliveryDecodeRecordings";
import { readVideoLog } from "../test/cli/readVideoLog";
import { writeDeliveryMp4Header } from "../test/cli/writeDeliveryMp4Header";
import { writeMp4Box } from "../test/mp4/writeMp4Box";
import { writeMp4Movie } from "../test/mp4/writeMp4Movie";
import { writeMp4Track } from "../test/mp4/writeMp4Track";
import type { runFfmpeg } from "../ffmpeg/runFfmpeg";
import { FFMPEG_LOG_OPTIONS } from "../ffmpeg/FFMPEG_LOG_OPTIONS";
import { decodeDelivery } from "./decodeDelivery";

describe("decodeDelivery", () => {
  const thresholds: IAutoMovieDeliveryContentAudit.IThresholds = {
    black: { minimumDuration: { ticks: 1, timeBase: [1, 10] }, minimumPictureRatio: 0.98, maximumPixelThreshold: 0.1 },
    frozen: { minimumDuration: { ticks: 1, timeBase: [1, 10] }, maximumMeanDifference: 0.001 },
    silence: { minimumDuration: { ticks: 2, timeBase: [1, 8000] }, maximumAmplitude: 0.05 },
  };
  // Five 1001-tick frames at 1/30000: 30000/1001 frames per second.
  const expected = { frameRate: [30_000, 1001] as const, frameCount: 5 };
  const headers: string[] = [
    "Input #0, mov,mp4,m4a,3gp,3g2,mj2, from 'film attempt.partial.mp4':",
    "  Stream #0:0[0x1](und): Video: h264 (High)",
    "Stream mapping:",
    "  Stream #0:0 -> #0:0 (h264 (native) -> wrapped_avframe (native))",
    "[Parsed_showinfo_0 @ abc] config in time_base: 1/30000, frame_rate: 30000/1001",
  ];
  const picture = (index: number, pts: number, time: string): string =>
    `[Parsed_showinfo_0 @ abc] n: ${index} pts: ${pts} pts_time:${time} duration: 1001 duration_time:0.0333667 fmt:yuv420p`;
  const tag = (index: number, pts: number, time: string, value: string): string[] => [
    `[Parsed_metadata_3 @ def] frame:${index} pts:${pts} pts_time:${time}`,
    `[Parsed_metadata_3 @ def] ${value}`,
  ];
  // Black from frame 1 closes at the nonblack frame 3; a freeze from frame 2 stays open at EOF.
  const log: string = [
    ...headers,
    picture(0, 0, "0"),
    picture(1, 1001, "0.0333667"),
    ...tag(1, 1001, "0.0333667", "lavfi.black_start=0.0333667"),
    picture(2, 2002, "0.0667333"),
    picture(3, 3003, "0.1001"),
    ...tag(3, 3003, "0.1001", "lavfi.black_end=0.1001"),
    picture(4, 4004, "0.133467"),
    ...tag(4, 4004, "0.133467", "lavfi.freezedetect.freeze_start=0.0667333"),
    "[blackdetect @ abc] black_start:0.0333667 black_end:0.1001 black_duration:0.0667333",
  ].join("\n");
  const audioListed: string = log.replace(
    "\nStream mapping:",
    "\n  Stream #0:1[0x2](und): Audio: aac (LC), 48000 Hz, stereo\nStream mapping:",
  );
  const video = (ticks: number): IAutoMovieDeliveryContentAudit.ITimestamp => ({ ticks, timeBase: [1, 30_000] });
  const audio = (ticks: number): IAutoMovieDeliveryContentAudit.ITimestamp => ({ ticks, timeBase: [1, 8000] });
  // Six stereo frames at 8 kHz: loud, quiet, quiet, loud, quiet, quiet across both channels.
  const pcm: Buffer = Buffer.alloc(48);
  [0.1, 0.5, 0, 0, 0.01, -0.04, 0, -0.5, 0, 0, 0, 0].forEach((sample: number, index: number): void => {
    pcm.writeFloatLE(sample, index * 4);
  });
  const sampleLines: [string, string] = [
    "[Parsed_ashowinfo_1 @ abc] n:0 pts:0 pts_time:0 fmt:flt channels:2 chlayout:stereo rate:8000 nb_samples:3 checksum:00",
    "[Parsed_ashowinfo_1 @ abc] n:1 pts:3 pts_time:0.000375 fmt:flt channels:2 chlayout:stereo rate:8000 nb_samples:3 checksum:00",
  ];

  /** A delivery path holding a six-sample audio movie header, under a space in its name. */
  async function withDelivery(run: (file: string) => Promise<void>): Promise<void> {
    const folder: string = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-delivery-decode-"));
    try {
      const file: string = path.join(folder, "film attempt.partial.mp4");
      await fs.writeFile(file, writeDeliveryMp4Header({ movieTimescale: 8000, timescale: 8000, samples: [[2, 3]] }));
      await run(file);
    } finally {
      await fs.rm(folder, { recursive: true });
    }
  }

  /** Decode through a process that answers the video pass with `videoLog` and splits the audio output across chunks. */
  function decode(
    file: string,
    videoLog: string,
    invocations: (readonly string[])[] = [],
    lastFrame: string = sampleLines[1],
    finalByte: number = pcm.length,
  ): Promise<IAutoMovieDeliveryContentAudit.IProps["streams"]> {
    const run: typeof runFfmpeg = async (binary, args, _accept, output) => {
      assert.equal(binary, "fixture-ffmpeg");
      invocations.push(args);
      if (args.includes("0:v:0")) {
        // A pipe cuts the log anywhere, and a run whose log is read hands back no whole one.
        for (let at: number = 0; at < videoLog.length; at += 7)
          output!.stderr!(videoLog.slice(at, at + 7));
        return "";
      }
      output?.stdout?.(pcm.subarray(0, 5));
      output?.stderr?.(sampleLines[0].slice(0, 47));
      output?.stderr?.(sampleLines[0].slice(47) + "\n" + lastFrame);
      output?.stdout?.(pcm.subarray(5, 14));
      output?.stdout?.(pcm.subarray(14, 35));
      output?.stdout?.(pcm.subarray(35, finalByte));
      return "";
    };
    return decodeDelivery("fixture-ffmpeg", file, expected, thresholds, run);
  }

  test("decodes a video-only delivery once on its exact fractional clock", async () => {
    await withDelivery(async (file: string): Promise<void> => {
      const invocations: (readonly string[])[] = [];
      assert.deepEqual(await decode(file, log, invocations), {
        video: {
          success: true,
          index: 0,
          start: video(0),
          end: video(5005),
          continuous: true,
          observations: [
            { detector: "black", start: video(1001), end: video(3003) },
            { detector: "frozen", start: video(2002), end: null },
          ],
        },
        audio: [],
      });
      assert.equal(invocations.length, 1);
    });
  });

  test("tells the listing of the streams and nothing of the frames behind it", async () => {
    await withDelivery(async (file: string): Promise<void> => {
      const heard: string[] = [];
      const frames: string = Array.from({ length: 512 }, (): string => picture(0, 0, "0")).join("\n");
      await decodeDelivery("fixture-ffmpeg", file, expected, thresholds, async (_binary, args, _accept, output) => {
        if (args.includes("0:v:0")) output!.stderr!(`ffmpeg version 7\r\n${log.replaceAll("\n", "\r\n")}\r\n${frames}\n`);
        return "";
      }, undefined, (listing: string): void => void heard.push(listing));
      assert.deepEqual(heard, [headers.slice(0, 3).join("\n")]);
    });
  });

  test("decodes a listed audio stream in one more pass and keeps stereo silence on the sample clock", async () => {
    await withDelivery(async (file: string): Promise<void> => {
      const invocations: (readonly string[])[] = [];
      const decoded = await decode(file, audioListed, invocations);
      assert.equal(invocations.length, 2);
      for (const args of invocations)
        assert.deepEqual(args.slice(0, FFMPEG_LOG_OPTIONS.length), FFMPEG_LOG_OPTIONS);
      const [videoArgs, audioArgs] = invocations.map(
        (args: readonly string[]): readonly string[] => args.slice(FFMPEG_LOG_OPTIONS.length),
      ) as [readonly string[], readonly string[]];
      assert.deepEqual(videoArgs.slice(0, 10), ["-nostdin", "-nostats", "-xerror", "-copyts", "-i", file, "-map", "0:v:0", "-an", "-vf"]);
      // The freeze detector starts one frame early so a final frame can qualify.
      assert.equal(
        videoArgs[10],
        "showinfo=checksum=0,blackdetect=d=0:pic_th=0.98:pix_th=0.1,freezedetect=n=0.001:d=66632us,metadata=mode=print",
      );
      assert.deepEqual(videoArgs.slice(-5), ["-fps_mode", "passthrough", "-f", "null", "-"]);
      assert.deepEqual(audioArgs.slice(6), [
        "-map", "0:a:0", "-vn", "-af", "aformat=sample_fmts=flt,ashowinfo", "-c:a", "pcm_f32le", "-f", "f32le", "pipe:1",
      ]);
      assert.equal(decoded.audio.length, 1);
      assert.deepEqual(decoded.audio[0], {
        success: true,
        index: 1,
        sampleRate: 8000,
        start: audio(0),
        end: audio(6),
        continuous: true,
        observations: [
          { detector: "silence", start: audio(1), end: audio(3) },
          { detector: "silence", start: audio(4), end: null },
        ],
      });
    });
  });

  test("leaves the video uncovered without a native frame duration or with an ambiguous freeze time", async () => {
    await withDelivery(async (file: string): Promise<void> => {
      for (const changed of [
        log.replace("duration: 1001", "duration: 0"),
        log.replace("pts: 0 pts_time:0 ", "pts: 0 pts_time:0.0667333 "),
      ]) {
        const { video: decoded } = await decode(file, changed);
        assert.equal(decoded.success ? "decoded" : decoded.type, "uncovered");
      }
    });
  });

  test("leaves partial PCM uncovered and keeps a native audio gap discontinuous", async () => {
    await withDelivery(async (file: string): Promise<void> => {
      const truncated = await decode(file, audioListed, [], sampleLines[1], pcm.length - 1);
      assert.deepEqual(truncated.audio.map((stream) => stream.success ? "decoded" : stream.type), ["uncovered"]);
      const gap = await decode(file, audioListed, [], sampleLines[1].replace("pts:3 ", "pts:4 "));
      assert.deepEqual(gap.audio[0], {
        success: true,
        index: 1,
        sampleRate: 8000,
        start: audio(0),
        end: audio(7),
        continuous: false,
        observations: [],
      });
    });
  });

  test("keeps a decoder refusal as the reason both streams are uncovered", async () => {
    await withDelivery(async (file: string): Promise<void> => {
      const refused = await decodeDelivery("fixture-ffmpeg", file, expected, thresholds, async () => {
        throw new Error("Decoder exited before EOF");
      });
      assert.deepEqual(refused.video, { success: false, type: "uncovered", reason: "Decoder exited before EOF" });
      assert.deepEqual(refused.audio.map((stream) => stream.success ? "decoded" : stream.type), ["uncovered"]);
    });
  });

  test("decodes every listed sound track by its place and reads the role and language the file states", async () => {
    const track = (name: string, language: string): Buffer =>
      writeMp4Track({ handler: "soun", timescale: 8000, times: [[2, 3]], name, language });
    const folder: string = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-delivery-tracks-"));
    try {
      const file: string = path.join(folder, "film.mp4");
      await fs.writeFile(
        file,
        writeMp4Box("moov", writeMp4Movie(
          8000,
          writeMp4Track({ handler: "vide", timescale: 30_000, times: [[5, 1001]] }),
          track("mix", "eng"),
          track("commentary", "kor"),
        )),
      );
      const invocations: (readonly string[])[] = [];
      const decoded = await decode(
        file,
        audioListed.replace("\nStream mapping:", "\n  Stream #0:2[0x3](kor): Audio: aac (LC), 48000 Hz, stereo\nStream mapping:"),
        invocations,
      );
      assert.deepEqual(
        invocations.slice(1).map((args) => args[args.indexOf("-map") + 1]),
        ["0:a:0", "0:a:1"],
      );
      assert.deepEqual(
        decoded.audio.map((stream) => stream.success && [stream.index, stream.role, stream.language, stream.end]),
        [
          [1, "mix", "eng", audio(6)],
          [2, "commentary", "kor", audio(6)],
        ],
      );
    } finally {
      await fs.rm(folder, { recursive: true });
    }
  });

  test("covers one exact tick at 1 fps and leaves a frame on an unsafe time base uncovered", async () => {
    await withDelivery(async (file: string): Promise<void> => {
      const decodeOneFrame = (timeBase: string) =>
        decodeDelivery("fixture-ffmpeg", file, { frameRate: [1, 1], frameCount: 1 }, thresholds, async (_binary, _args, _accept, output): Promise<string> => {
          output!.stderr!([
            ...headers.slice(0, -1),
            `[Parsed_showinfo_0 @ abc] config in time_base: ${timeBase}, frame_rate: 1/1`,
            "[Parsed_showinfo_0 @ abc] n: 0 pts: 0 pts_time:0 duration: 1 duration_time:1 fmt:yuv420p",
          ].join("\n"));
          return "";
        });
      assert.deepEqual((await decodeOneFrame("1/1")).video, {
        success: true,
        index: 0,
        start: { ticks: 0, timeBase: [1, 1] },
        end: { ticks: 1, timeBase: [1, 1] },
        continuous: true,
        observations: [],
      });
      // This ratio would round to one second per tick.
      assert.deepEqual((await decodeOneFrame("9007199254740993/9007199254740992")).video, {
        success: false,
        type: "uncovered",
        reason: "Incomplete or invalid decoder frame evidence",
      });
    });
  });
});

describe("decodeDelivery of recorded FFmpeg logs, audited by Render", () => {
  // Twelve frames at 10 fps; MP4 frames are 1024 ticks of 1/10240.
  const expected = { frameCount: 12, frameRate: [10, 1] as const };
  const thresholds: IAutoMovieDeliveryContentAudit.IThresholds = {
    black: { minimumDuration: { ticks: 1, timeBase: [1, 5] }, minimumPictureRatio: 0.98, maximumPixelThreshold: 0.1 },
    frozen: { minimumDuration: { ticks: 3, timeBase: [1, 10] }, maximumMeanDifference: 0.001 },
    silence: { minimumDuration: { ticks: 1, timeBase: [1, 5] }, maximumAmplitude: 0.001 },
  };
  // Real FFmpeg logs of real encodes and of the drawn frames each encode read.
  const recordings: Record<string, string> = {
    "ok.mp4": deliveryDecodeRecordings.deliveredOk,
    "black.mp4": deliveryDecodeRecordings.deliveredBlack,
    "frozen.mp4": deliveryDecodeRecordings.deliveredFrozen,
    "fade.mp4": deliveryDecodeRecordings.deliveredFade,
    "hold.mp4": deliveryDecodeRecordings.deliveredHold,
    "long.mp4": deliveryDecodeRecordings.deliveredLong,
    "src-plain/frame_%05d.png": deliveryDecodeRecordings.sourcePlain,
    "src-fade/frame_%05d.png": deliveryDecodeRecordings.sourceFade,
    "src-hold/frame_%05d.png": deliveryDecodeRecordings.sourceHold,
  };
  const replay: typeof runFfmpeg = async (_binary, args, _accept, output): Promise<string> => {
    assert.equal(args[args.indexOf("-vf") + 1], deliveryDecodeRecordingFilter);
    const log: string | undefined = recordings[args[args.indexOf("-i") + 1] ?? ""];
    if (log === undefined) throw new Error(`No recording for ${args.join(" ")}`);
    output!.stderr!(log);
    return "";
  };
  async function deliver(
    file: string,
    source: string,
    policy: Partial<IAutoMovieDeliveryContentAudit.IPropsExpected> = {},
    drawn: string | null = recordings[`src-${source}/frame_%05d.png`]!,
  ): Promise<IAutoMovieDeliveryContentAudit.IResult> {
    const video: IAutoMovieDeliveryContentAudit.IStream = drawn === null
      ? { success: false, type: "uncovered", reason: "The drawn frames were already removed" }
      : (await readVideoLog(drawn, expected)).video;
    return AutoMovieRenderDelivery.auditContent({
      source: { file, sha256: "ab".repeat(32) },
      expected: { ...expected, audioRequired: false, contentRequired: false, ...policy },
      thresholds,
      streams: await decodeDelivery("ffmpeg", file, expected, thresholds, replay),
      reference: { video, audio: [] },
    });
  }
  const mp4 = (frame: number): IAutoMovieDeliveryContentAudit.ITimestamp => ({ ticks: frame * 1024, timeBase: [1, 10_240] });
  const content = (result: IAutoMovieDeliveryContentAudit.IResult) =>
    result.findings.flatMap((finding) =>
      finding.kind === "content" ? [[finding.detector, finding.outcome, finding.blocking, finding.start, finding.end]] : [],
    );

  test("delivers a clean encode and blocks black or a freeze the encode added", async () => {
    const ok = await deliver("ok.mp4", "plain");
    assert.deepEqual([ok.findings, ok.passed], [[], true]);
    const black = await deliver("black.mp4", "plain");
    assert.deepEqual(content(black), [
      ["black", "unexpected", true, mp4(4), mp4(8)],
      ["frozen", "unexpected", true, mp4(4), mp4(8)],
    ]);
    assert.equal(black.passed, false);
    assert.deepEqual(content(await deliver("frozen.mp4", "plain")), [["frozen", "unexpected", true, mp4(5), mp4(11)]]);
  });

  test("attributes a drawn fade and hold to the film and asks approval only under declared intent", async () => {
    const fade = await deliver("fade.mp4", "fade");
    assert.deepEqual(content(fade), [
      ["black", "drawn", false, mp4(8), mp4(12)],
      ["frozen", "drawn", false, mp4(8), mp4(12)],
    ]);
    assert.equal(fade.passed, true);
    assert.equal((await deliver("fade.mp4", "fade", { contentRequired: true })).passed, false);
    const allowed = await deliver("fade.mp4", "fade", {
      contentRequired: true,
      allowances: (["black", "frozen"] as const).map((detector) => ({
        detector,
        start: { ticks: 8, timeBase: [1, 10] as [number, number] },
        end: { ticks: 12, timeBase: [1, 10] as [number, number] },
      })),
    });
    assert.deepEqual([content(allowed).map(([, outcome]) => outcome), allowed.passed], [["intentional", "intentional"], true]);
    assert.deepEqual(content(await deliver("hold.mp4", "hold")), [["frozen", "drawn", false, mp4(3), mp4(9)]]);
  });

  test("blocks an extra frame, missing required sound and encoded black whose reference is lost", async () => {
    const long = await deliver("long.mp4", "plain");
    assert.deepEqual(long.findings.map(({ kind, blocking, media }) => [kind, blocking, media]), [["timing-mismatch", true, "video"]]);
    const silent = await deliver("ok.mp4", "plain", { audioRequired: true });
    assert.deepEqual(silent.findings.map(({ kind, media }) => [kind, media]), [["missing-stream", "audio"]]);
    const lost = await deliver("black.mp4", "plain", {}, null);
    assert.deepEqual(content(lost).map(([detector, outcome, blocking]) => [detector, outcome, blocking]), [
      ["black", "unclassified", true],
      ["frozen", "unclassified", true],
    ]);
  });
});
