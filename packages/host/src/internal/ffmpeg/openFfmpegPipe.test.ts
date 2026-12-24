import assert from "node:assert/strict";
import { createHash, type Hash } from "node:crypto";
import * as fs from "node:fs/promises";
import { createRequire } from "node:module";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import type { IDeliveryDecode } from "../delivery/IDeliveryDecode";
import type { IDeliveryVideoLog } from "../delivery/IDeliveryVideoLog";
import { createDeliveryVideoLog } from "../delivery/createDeliveryVideoLog";
import type { IFrameBufferSlot } from "../page/IFrameBufferSlot";
import { createFrameBufferSlot } from "../page/createFrameBufferSlot";
import type { IFfmpegPipe } from "./IFfmpegPipe";
import type { IFfmpegPipeLog } from "./IFfmpegPipeLog";
import { createFfmpegPipeLog } from "./createFfmpegPipeLog";
import { openFfmpegPipe } from "./openFfmpegPipe";
import { resolveFfmpeg } from "./resolveFfmpeg";
import { runFfmpeg } from "./runFfmpeg";

const NODE: string = process.execPath;
const DIGEST_SINK: string = [
  'const hash = require("node:crypto").createHash("sha256");',
  'process.stdin.on("data", chunk => {',
  '  hash.update(chunk);',
  '  if (process.argv[1] === "slow") {',
  '    process.stdin.pause();',
  '    setImmediate(() => process.stdin.resume());',
  '  }',
  '});',
  'process.stdin.on("end", () => process.stderr.write(hash.digest("hex")));',
].join("\n");

describe("openFfmpegPipe", (): void => {
  test("streams binary chunks to stdin and resolves with stderr on status 0", async (): Promise<void> => {
    const pipe: IFfmpegPipe = openFfmpegPipe(NODE, [
      "-e",
      'const chunks = []; process.stdin.on("data", (c) => chunks.push(c)); process.stdin.on("end", () => { process.stderr.write("bytes:" + Buffer.concat(chunks).length); });',
    ]);
    await pipe.write(new Uint8Array([1, 2, 3, 4]));
    await pipe.write(new Uint8Array([5, 6, 7]));
    const log: string = await pipe.finish();
    assert.equal(log, "bytes:7");
  });

  test("rejects with exit status and stderr tail when the child fails", async (): Promise<void> => {
    const pipe: IFfmpegPipe = openFfmpegPipe(NODE, [
      "-e",
      'process.stderr.write("fatal error\\n"); process.exit(2);',
    ]);
    await assert.rejects(pipe.finish(), /exited with 2:\nfatal error/u);
  });

  test("drives the caller's own runner through the same frames, log and failure", async (): Promise<void> => {
    const received: number[][] = [];
    const lines: string[] = [];
    const pipe: IFfmpegPipe = openFfmpegPipe(
      "recorded",
      ["-i", "pipe:0"],
      (line: string): void => {
        lines.push(line);
      },
      async (binary, args, _accept, output): Promise<string> => {
        for await (const chunk of output!.stdin!) received.push([...chunk]);
        output!.stderr!([binary, ...args].join(" ") + "\n");
        return "";
      },
    );
    await pipe.write(Uint8Array.of(1, 2));
    await pipe.write(Uint8Array.of(3));
    await pipe.finish();
    assert.deepEqual(received, [[1, 2], [3]]);
    assert.deepEqual(lines, ["recorded -i pipe:0"]);

    const deaf: IFfmpegPipe = openFfmpegPipe(
      "deaf", [], undefined, async (): Promise<string> => "",
    );
    await assert.rejects(
      deaf.write(Uint8Array.of(1)),
      /deaf closed before receiving all frames/u,
    );
  });

  test("FFmpeg losslessly keeps eight streamed frames", async (): Promise<void> => {
    const ffmpeg: string = resolveFfmpeg({
      env: process.env,
      load: (id: "ffmpeg-static"): string | null =>
        createRequire(__filename)(id) as string | null,
    });
    const root: string = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-pipe-"));
    try {
      const film: string = path.join(root, "film.mkv");
      const raster: string[] = ["-f", "rawvideo", "-pix_fmt", "rgba"];
      const pipe: IFfmpegPipe = openFfmpegPipe(ffmpeg, [
        ...raster, "-s", "16x16", "-r", "8", "-i", "pipe:0",
        "-c:v", "ffv1", "-pix_fmt", "bgra", film,
      ]);
      const frames: Buffer[] = Array.from({ length: 8 }, (_: unknown, frame: number): Buffer =>
        Buffer.from(Array.from({ length: 16 * 16 * 4 }, (_byte: unknown, at: number): number => (at * 7 + frame * 31) % 256)),
      );
      for (const frame of frames) await pipe.write(frame);
      await pipe.finish();
      const decoded: Buffer[] = [];
      await runFfmpeg(ffmpeg, ["-i", film, ...raster, "pipe:1"], undefined, {
        stdout: (chunk: Buffer): void => {
          decoded.push(chunk);
        },
      });
      assert.deepEqual(Buffer.concat(decoded), Buffer.concat(frames));
    } finally {
      await fs.rm(root, { recursive: true });
    }
  });

  test("aborts a long-running child cleanly without hanging or rejecting", async (): Promise<void> => {
    const pipe: IFfmpegPipe = openFfmpegPipe(NODE, [
      "-e",
      "process.stdin.resume(); setInterval(() => {}, 1000);",
    ]);
    await pipe.write(new Uint8Array([9, 8, 7]));
    await pipe.abort();
  });

  test("bounds both successful stderr and a failing diagnostic with no newlines", async (): Promise<void> => {
    const output: string = 'process.stderr.write("x".repeat(1024 * 1024) + "final diagnostic");';
    const successful: IFfmpegPipe = openFfmpegPipe(NODE, ["-e", output]);
    const failed: IFfmpegPipe = openFfmpegPipe(NODE, ["-e", "process.exitCode = 7;" + output]);
    const log: string = await successful.finish();
    const failure: unknown = await failed.finish().catch((error: unknown): unknown => error);
    assert.ok(failure instanceof Error);
    assert.match(failure.message, /exited with 7:/u);
    assert.ok(failure.message.endsWith("final diagnostic\n(the start of its log was dropped)"));
    assert.ok(log.endsWith("final diagnostic"));
    assert.deepEqual([log.length <= 65536, failure.message.length <= 65536 + NODE.length + 64], [true, true]);
  });
});

test("both backpressured sinks receive exact rasters through two draws ahead", async (): Promise<void> => {
  const encoder: IFfmpegPipe = openFfmpegPipe(NODE, ["-e", DIGEST_SINK, "fast"]);
  const reference: IFfmpegPipe = openFfmpegPipe(NODE, ["-e", DIGEST_SINK, "slow"]);
  const slot: IFrameBufferSlot = createFrameBufferSlot();
  const expected: Hash = createHash("sha256");
  const backing: Set<ArrayBufferLike> = new Set();
  const ahead: Uint8Array[] = [];
  try {
    for (let index: number = 0; index < 16; ++index) {
      // Several transport chunks per raster, larger than the pipe watermark.
      const frame: Buffer = slot.acquire(512 * 256 * 4);
      frame.fill(index);
      expected.update(frame);
      backing.add(frame.buffer);
      ahead.push(frame);
      if (ahead.length === 3) {
        const bytes: Uint8Array = ahead.shift()!;
        await Promise.all([encoder.write(bytes), reference.write(bytes)]);
        assert.ok(bytes.every((value: number): boolean => value === index - 2));
        slot.release(bytes);
      }
    }
    for (const bytes of ahead) await Promise.all([encoder.write(bytes), reference.write(bytes)]);
    const digest: string = expected.digest("hex");
    assert.deepEqual(await Promise.all([encoder.finish(), reference.finish()]), [digest, digest]);
    assert.equal(backing.size, 3);
  } finally {
    slot.clear();
    await Promise.all([encoder.abort(), reference.abort()]);
  }
});

test("a reference reader sees earlier lines and final UTF-8 text beyond the diagnostic window", async (): Promise<void> => {
  const rows: string[] = [];
  const pipe: IFfmpegPipe = openFfmpegPipe(NODE, [
    "-e",
    'process.stderr.write("header\\r\\n" + "skip\\n".repeat(32768) + "last π");',
  ], (line: string): void => {
    if (line !== "skip") rows.push(line);
  });
  const suffix: string = await pipe.finish();
  assert.ok(!suffix.includes("header"));
  assert.deepEqual(rows, ["header", "last π"]);
});

test("a reader receives a line longer than the kept text whole", async (): Promise<void> => {
  const lengths: number[] = [];
  const pipe: IFfmpegPipe = openFfmpegPipe(NODE, [
    "-e", 'process.stderr.write("x".repeat(65537) + "\\nend");',
  ], (line: string): void => { lengths.push(line.length); });
  await pipe.finish();
  assert.deepEqual(lengths, [65537, 3]);
});

test("a failing consumer and a premature exit refuse their operations", async (): Promise<void> => {
  const broken: IFfmpegPipe = openFfmpegPipe(NODE, [
    "-e", 'process.stderr.write("line");',
  ], (): void => { throw new Error("The reader refuses the line"); });
  await assert.rejects(broken.finish(), /reference log consumer failed/u);
  const early: IFfmpegPipe = openFfmpegPipe(NODE, [
    "-e", 'process.stderr.write("encoder failed"); process.exitCode = 2;',
  ]);
  try {
    await assert.rejects(early.write(new Uint8Array(8 * 1024 * 1024)));
    await assert.rejects(early.finish(), /exited with 2:\nencoder failed/u);
  } finally {
    await early.abort();
  }
});

test("fragmented reference timing and detector records survive unrelated log volume", async (): Promise<void> => {
  const reader: IDeliveryVideoLog = createDeliveryVideoLog();
  const stderr: IFfmpegPipeLog = createFfmpegPipeLog(reader.push);
  stderr.push("Input #0, rawvideo\r\n  Stream #0:0: Video: rawvideo\r\nStream mapping:\r");
  stderr.push("\n[Parsed_showinfo_0 @ x] config in time_base: 1/24, fps: 24\n");
  stderr.push("[Parsed_showinfo_0 @ x] n: 0 pts: 0 pts_time:0 duration: 1 x\n");
  stderr.push("[Parsed_metadata_4 @ x] frame:0 pts:0 pts_time:0\n[Parsed_metadata_4 @ x] lavfi.black_sta");
  stderr.push("rt=0\n");
  for (let i: number = 0; i < 32; ++i) stderr.push("diagnostic text\n".repeat(512));
  stderr.push("[Parsed_showinfo_0 @ x] n: 1 pts: 1 pts_time:0.04166666666666667 duration: 1 x\n");
  stderr.push("[Parsed_metadata_4 @ x] frame:1 pts:1 pts_time:0.04166666666666667\n");
  stderr.push("[Parsed_metadata_4 @ x] lavfi.black_end=0.04166666666666667");
  assert.ok(!stderr.finish().includes("Stream mapping"));
  const decoded: IDeliveryDecode = await reader.finish({ frameRate: [24, 1], frameCount: 2 });
  assert.ok(decoded.video.success && decoded.video.continuous);
  assert.deepEqual(decoded.video.observations, [{
    detector: "black",
    start: { ticks: 0, timeBase: [1, 24] },
    end: { ticks: 1, timeBase: [1, 24] },
  }]);
});

test("a small write resolves only after the pipe relinquishes its bytes", async (): Promise<void> => {
  const pipe: IFfmpegPipe = openFfmpegPipe(NODE, ["-e", DIGEST_SINK, "slow"]);
  // Each write fits under the usual high-water mark, but the sequence
  // outruns the reader during child startup. Poison the view on return.
  const bytes: Buffer = Buffer.alloc(4096);
  const expected: Hash = createHash("sha256");
  try {
    for (let i: number = 0; i < 512; ++i) {
      bytes.fill(i);
      expected.update(bytes);
      await pipe.write(bytes);
      bytes.fill(0xad);
    }
    assert.equal(await pipe.finish(), expected.digest("hex"));
  } finally {
    await pipe.abort();
  }
});
