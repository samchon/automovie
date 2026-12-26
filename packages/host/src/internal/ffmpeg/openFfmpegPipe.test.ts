import assert from "node:assert/strict";
import { setImmediate } from "node:timers/promises";
import { describe, test } from "vitest";

import type { AutoMovieHostFfmpeg } from "../../ffmpeg/AutoMovieHostFfmpeg";
import type { IDeliveryDecode } from "../delivery/IDeliveryDecode";
import type { IDeliveryVideoLog } from "../delivery/IDeliveryVideoLog";
import { createDeliveryVideoLog } from "../delivery/createDeliveryVideoLog";
import type { IFrameBufferSlot } from "../page/IFrameBufferSlot";
import { createFrameBufferSlot } from "../page/createFrameBufferSlot";
import type { IFfmpegPipe } from "./IFfmpegPipe";
import type { IFfmpegPipeLog } from "./IFfmpegPipeLog";
import { createFfmpegPipeLog } from "./createFfmpegPipeLog";
import { openFfmpegPipe } from "./openFfmpegPipe";

/** A process that reads its whole input and writes the given text to its error output. */
function writer(chunks: readonly string[]): AutoMovieHostFfmpeg.IRun {
  return async (_binary, _args, _accept, output): Promise<string> => {
    for await (const _ of output!.stdin!);
    for (const chunk of chunks) output!.stderr!(chunk);
    return "";
  };
}

describe("openFfmpegPipe", (): void => {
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
    assert.equal(await pipe.finish(), "recorded -i pipe:0\n");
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

  test("refuses the frame under way, later frames and the end with the failure of the process", async (): Promise<void> => {
    const failure: Error = new Error("FFmpeg encoder exited with 2:\nfatal error");
    const pipe: IFfmpegPipe = openFfmpegPipe(
      "encoder", [], undefined, async (_binary, _args, _accept, output): Promise<string> => {
        for await (const _ of output!.stdin!) throw failure;
        return "";
      },
    );
    await Promise.all(
      [pipe.write(Uint8Array.of(1)), pipe.write(Uint8Array.of(2)), pipe.finish()].map(
        (refused: Promise<unknown>): Promise<void> => assert.rejects(refused, failure),
      ),
    );
  });

  test("an abort stops the process, refuses the frame under way and does not reject", async (): Promise<void> => {
    let stopped: number = 0;
    const pipe: IFfmpegPipe = openFfmpegPipe(
      "endless", [], undefined, (_binary, _args, _accept, output): Promise<string> =>
        new Promise<string>((_resolve: (log: string) => void, reject: (error: Error) => void): void => {
          output!.signal!.addEventListener("abort", (): void => {
            ++stopped;
            reject(new Error("killed"));
          });
        }),
    );
    const refused: Promise<void> = assert.rejects(pipe.write(Uint8Array.of(9)), /endless was stopped/u);
    await pipe.abort();
    await refused;
    assert.equal(stopped, 1);
  });

  test("keeps the last 65,536 characters of a log, however it arrives", async (): Promise<void> => {
    // "final diagnostic" has 16 characters.
    const kept: string = "x".repeat(65_520) + "final diagnostic";
    const block: string = "x".repeat(4096);
    for (const chunks of [
      ["x".repeat(1024 * 1024) + "final diagnostic"],
      [...Array.from({ length: 256 }, (): string => block), "final diagnostic"],
    ]) {
      const log: string = await openFfmpegPipe("loud", [], undefined, writer(chunks)).finish();
      assert.ok(log === kept, `${log.length} characters kept`);
    }
  });

  test("a reader sees every line whole, also those beyond the kept text", async (): Promise<void> => {
    const rows: string[] = [];
    const pipe: IFfmpegPipe = openFfmpegPipe(
      "talking",
      [],
      (line: string): void => {
        if (line !== "skip") rows.push(line.length > 80 ? `${line.length} characters` : line);
      },
      writer(["head", "er\r", "\n" + "skip\n".repeat(32_768), "x".repeat(65_000), "x".repeat(537) + "\nlast ", "\u03c0"]),
    );
    const suffix: string = await pipe.finish();
    assert.ok(!suffix.includes("header"));
    assert.deepEqual(rows, ["header", "65537 characters", "last \u03c0"]);
  });

  test("a failing reader refuses the end, whether its line came whole or was the open last one", async (): Promise<void> => {
    const cause: Error = new Error("The reader refuses the line");
    for (const text of ["line\n", "line"])
      await assert.rejects(
        openFfmpegPipe("read", [], (): void => {
          throw cause;
        }, writer([text])).finish(),
        (error: Error): boolean => {
          assert.equal(error.message, "FFmpeg reference log consumer failed");
          assert.equal(error.cause, cause);
          return true;
        },
      );
  });
});

test("a fast and a slow process receive exact rasters through two draws ahead of three buffers", async (): Promise<void> => {
  const received: Record<"fast" | "slow", Buffer[]> = { fast: [], slow: [] };
  function open(speed: "fast" | "slow"): IFfmpegPipe {
    return openFfmpegPipe(speed, [], undefined, async (_binary, _args, _accept, output): Promise<string> => {
      for await (const chunk of output!.stdin!) {
        if (speed === "slow") await setImmediate();
        received[speed].push(Buffer.from(chunk));
      }
      return "";
    });
  }
  const pipes: IFfmpegPipe[] = [open("fast"), open("slow")];
  const slot: IFrameBufferSlot = createFrameBufferSlot();
  const backing: Set<ArrayBufferLike> = new Set();
  const ahead: Uint8Array[] = [];
  const write = (bytes: Uint8Array): Promise<void[]> =>
    Promise.all(pipes.map((pipe: IFfmpegPipe): Promise<void> => pipe.write(bytes)));
  for (let index: number = 0; index < 16; ++index) {
    const frame: Buffer = slot.acquire(64);
    frame.fill(index);
    backing.add(frame.buffer);
    ahead.push(frame);
    if (ahead.length === 3) {
      const bytes: Uint8Array = ahead.shift()!;
      await write(bytes);
      slot.release(bytes);
    }
  }
  for (const bytes of ahead) await write(bytes);
  await Promise.all(pipes.map((pipe: IFfmpegPipe): Promise<string> => pipe.finish()));
  // The writer overwrites a buffer as soon as both processes gave it back.
  const drawn: Buffer[] = Array.from({ length: 16 }, (_: unknown, index: number): Buffer => Buffer.alloc(64, index));
  assert.deepEqual(received, { fast: drawn, slow: drawn });
  assert.equal(backing.size, 3);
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
