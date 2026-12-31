import assert from "node:assert/strict";
import childProcess from "node:child_process";
import { syncBuiltinESMExports } from "node:module";
import { afterEach, beforeEach, describe, test, vi } from "vitest";

import { runHostCommand } from "../command/runHostCommand";
import type { IStandInChild } from "../test/process/IStandInChild";
import { createStandInChild } from "../test/process/createStandInChild";
import { openFfmpegPipe } from "./openFfmpegPipe";
import { runFfmpeg } from "./runFfmpeg";

/** What the started process does. No process starts: the test plays it. */
let play: (child: IStandInChild) => void;
const children: IStandInChild[] = [];
const started: unknown[][] = [];

beforeEach((): void => {
  children.length = started.length = 0;
  vi.spyOn(childProcess, "spawn").mockImplementation(((
    binary: string,
    args: readonly string[],
    options: { readonly stdio: readonly string[] },
  ): IStandInChild => {
    started.push([binary, args, options]);
    const child: IStandInChild = createStandInChild(options.stdio);
    children.push(child);
    play(child);
    return child;
  }) as never);
  syncBuiltinESMExports();
});

afterEach((): void => {
  vi.restoreAllMocks();
  syncBuiltinESMExports();
});

describe("runFfmpeg", (): void => {
  test.each(["SIGINT", "SIGTERM"] as const)(
    "releases a blocked encoder input and both output pipes on command %s",
    async (name) => {
      const before = { SIGINT: process.rawListeners("SIGINT"), SIGTERM: process.rawListeners("SIGTERM") };
      const events: string[] = [];
      async function* frames(): AsyncGenerator<Uint8Array> {
        try {
          yield Uint8Array.of(1);
          assert.fail("Read past the blocked frame");
        } finally {
          events.push("released");
        }
      }
      play = (child) => {
        child.take = () => {
          // Leave the write pending until cancellation closes the child.
          child.stderr.write("encoding");
          child.stdout!.write("ready");
        };
        child.on("killed", (signal: string) => {
          events.push(signal);
          setImmediate(() => child.exit(null, signal));
        });
        child.on("close", () => events.push("closed"));
      };
      await assert.rejects(runHostCommand([{
        name: "encode", forms: ["encode"], summary: "Encode.", options: [],
        async run({ signal }) {
          await runFfmpeg("encoder", [], undefined, {
            signal,
            stdin: frames(),
            stderr: (text) => { events.push(text); },
            stdout(chunk) {
              events.push(chunk.toString());
              const added = process.rawListeners(name).filter((fn) => !before[name].includes(fn));
              assert.equal(added.length, 1);
              added[0]!.call(process, name);
            },
          });
          return 0;
        },
      }], ["node", "automovie", "encode"], "film", "bin"), (error: unknown) => {
        assert.ok(error instanceof Error && error.cause instanceof Error);
        assert.equal(error.message, `Interrupted by ${name}.`);
        assert.equal(error.cause.message, "FFmpeg encoder was stopped");
        return true;
      });
      assert.deepEqual(events, ["encoding", "ready", "SIGTERM", "closed", "released"]);
      const child = children[0]!;
      assert.deepEqual(child.kills, ["SIGTERM"]);
      for (const pipe of [child.stdin, child.stdout, child.stderr]) assert.ok(pipe?.destroyed);
      assert.deepEqual(process.rawListeners("SIGINT"), before.SIGINT);
      assert.deepEqual(process.rawListeners("SIGTERM"), before.SIGTERM);
    },
  );

  test("resolves with the whole error output on an accepted exit, a character split between chunks included", async (): Promise<void> => {
    play = (child: IStandInChild): void => {
      // U+03C0 is CF 80 in UTF-8.
      child.stderr.write(Buffer.from([0x70, 0xcf]));
      child.stderr.write(Buffer.from([0x80, 0x0a]));
      child.stderr.write("done\n");
      child.exit(0);
    };
    assert.equal(await runFfmpeg("ffmpeg", ["-i", "a b.mp4"]), "p\u03c0\ndone\n");
    // Without consumers the picture and the input stay closed, and no console window opens.
    assert.deepEqual(started, [
      ["ffmpeg", ["-i", "a b.mp4"], { stdio: ["ignore", "ignore", "pipe"], windowsHide: true }],
    ]);
  });

  test("accepts the exit statuses its caller allows", async (): Promise<void> => {
    play = (child: IStandInChild): void => {
      child.stderr.write("no output named");
      child.exit(1);
    };
    assert.equal(
      await runFfmpeg("ffmpeg", [], (code: number | null): boolean => code === 1),
      "no output named",
    );
  });

  test("rejects another status naming the binary, the status and the last log lines", async (): Promise<void> => {
    play = (child: IStandInChild): void => {
      for (let line: number = 0; line < 25; ++line) child.stderr.write(`line ${line}\n`);
      child.exit(3);
    };
    await assert.rejects(runFfmpeg("ffmpeg", []), {
      message: [
        "FFmpeg ffmpeg exited with 3:",
        "line 5", "line 6", "line 7", "line 8", "line 9", "line 10", "line 11", "line 12", "line 13", "line 14",
        "line 15", "line 16", "line 17", "line 18", "line 19", "line 20", "line 21", "line 22", "line 23", "line 24",
      ].join("\n"),
    });
  });

  test("streams each output to its consumer while still collecting the log", async (): Promise<void> => {
    play = (child: IStandInChild): void => {
      child.stdout!.write(Buffer.from([0, 255, 7]));
      child.stderr.write("frame");
      child.exit(0);
    };
    const stdout: number[] = [];
    const stderr: string[] = [];
    const log: string = await runFfmpeg("ffmpeg", [], undefined, {
      stdout: (chunk: Buffer): void => {
        stdout.push(...chunk);
      },
      stderr: (chunk: string): void => {
        stderr.push(chunk);
      },
    });
    assert.deepEqual([stdout, stderr.join(""), log], [[0, 255, 7], "frame", "frame"]);
  });

  test("keeps one bounded error tail with and without a consumer while delivering every chunk", async (): Promise<void> => {
    play = (child: IStandInChild): void => {
      child.stderr.write("x".repeat(70_000) + "TAIL");
      child.exit(0);
    };
    const seen: string[] = [];
    const log: string = await runFfmpeg("ffmpeg", [], undefined, {
      stderr: (chunk: string): void => { seen.push(chunk); },
    });
    assert.equal(seen.join("").length, 70_004);
    assert.equal(log.length, 65_536);
    assert.ok(log.endsWith("TAIL"));
    for (const reader of [undefined, (): void => undefined]) {
      const pipe = openFfmpegPipe("ffmpeg", [], reader);
      const kept: string = await pipe.finish();
      assert.equal(kept.length, 65_536);
      assert.ok(kept.endsWith("TAIL"));
    }
    play = (child: IStandInChild): void => {
      child.stderr.write("x".repeat(70_000) + "TAIL");
      child.exit(3);
    };
    await assert.rejects(
      runFfmpeg("ffmpeg", [], undefined, { stderr: (): void => undefined }),
      (error: Error): boolean => {
        assert.match(error.message, /\(the start of its log was dropped\)/u);
        assert.equal((error as Error & { log: string }).log.length, 65_536);
        return true;
      },
    );
  });

  test("stops the process at the first consumer failure and rejects with it after the close", async (): Promise<void> => {
    const events: string[] = [];
    play = (child: IStandInChild): void => {
      child.stdout!.write("a");
      child.on("killed", (signal: string): void => {
        events.push(signal);
        // A child may write on until the signal reaches it.
        child.stderr.push("late");
        setImmediate((): void => {
          events.push("exit");
          child.exit(null, signal);
        });
      });
    };
    let calls: number = 0;
    const failure: unknown = await runFfmpeg("ffmpeg", [], undefined, {
      stdout: (): void => {
        ++calls;
        throw new Error("too much PCM");
      },
      stderr: (): void => {
        ++calls;
      },
    }).catch((error: unknown): unknown => {
      events.push("rejected");
      return error;
    });
    assert.ok(failure instanceof Error);
    assert.equal(failure.message, "FFmpeg ffmpeg stdout consumer failed: too much PCM");
    assert.equal((failure.cause as Error).message, "too much PCM");
    assert.deepEqual([events, calls], [["SIGTERM", "exit", "rejected"], 1]);
    assert.deepEqual([children[0]!.stdout!.destroyed, children[0]!.stderr.destroyed], [true, true]);
  });

  test("stops the child once when its signal aborts, before or during the run, and not after it", async (): Promise<void> => {
    play = (child: IStandInChild): void => {
      child.stderr.write("ready\n");
      child.on("killed", (signal: string): void => child.exit(null, signal));
    };
    const during: AbortController = new AbortController();
    await assert.rejects(
      runFfmpeg("ffmpeg", [], undefined, {
        signal: during.signal,
        stderr: (): void => during.abort(),
      }),
      { message: "FFmpeg ffmpeg was stopped" },
    );
    await assert.rejects(
      runFfmpeg("ffmpeg", [], undefined, { signal: AbortSignal.abort() }),
      { message: "FFmpeg ffmpeg was stopped" },
    );
    const after: AbortController = new AbortController();
    play = (child: IStandInChild): void => child.exit(0);
    await runFfmpeg("ffmpeg", [], undefined, { signal: after.signal });
    after.abort();
    assert.deepEqual(children.map(({ kills }): string[] => kills), [["SIGTERM"], ["SIGTERM"], []]);
  });

  test("rejects a binary that does not start", async (): Promise<void> => {
    const missing: Error = Object.assign(new Error("spawn absent ENOENT"), { code: "ENOENT" });
    play = (child: IStandInChild): void => {
      setImmediate((): boolean => child.emit("error", missing));
    };
    await assert.rejects(runFfmpeg("absent", []), (error: Error): boolean => {
      assert.equal(error.message, "FFmpeg absent did not start");
      assert.equal(error.cause, missing);
      return true;
    });
  });

  test("asks its source for the next chunk only after the process has taken the last one", async (): Promise<void> => {
    const events: string[] = [];
    play = (child: IStandInChild): void => {
      child.take = (chunk: Buffer, done: () => void): void => {
        events.push(`offered ${chunk[0]}`);
        // The process reads the lent bytes some time after they were offered.
        setImmediate((): void => {
          events.push(`taken ${chunk[0]}`);
          done();
        });
      };
      child.stdin!.on("finish", (): void => {
        events.push("closed");
        child.exit(0);
      });
    };
    const lent: Uint8Array = new Uint8Array(1);
    async function* source(): AsyncGenerator<Uint8Array> {
      for (const value of [1, 2]) {
        lent[0] = value;
        yield lent;
        events.push(`asked after ${value}`);
      }
    }
    await runFfmpeg("ffmpeg", [], undefined, { stdin: source() });
    assert.deepEqual(events, [
      "offered 1", "taken 1", "asked after 1",
      "offered 2", "taken 2", "asked after 2",
      "closed",
    ]);
  });

  test("reports the exit of a process that leaves input behind, and closes the source", async (): Promise<void> => {
    let closed: boolean = false;
    async function* source(): AsyncGenerator<Uint8Array> {
      try {
        for (;;) yield Uint8Array.of(1);
      } finally {
        closed = true;
      }
    }
    play = (child: IStandInChild): void => {
      child.take = (): void => {
        child.stderr.write("encoder failed");
        child.exit(2);
      };
    };
    await assert.rejects(
      runFfmpeg("ffmpeg", [], undefined, { stdin: source() }),
      { message: "FFmpeg ffmpeg exited with 2:\nencoder failed" },
    );
    assert.equal(closed, true);
  });

  test("stops the process when its source fails", async (): Promise<void> => {
    async function* source(): AsyncGenerator<Uint8Array> {
      yield Uint8Array.of(1);
      throw new Error("no second frame");
    }
    play = (child: IStandInChild): void => {
      child.on("killed", (signal: string): void => child.exit(null, signal));
    };
    await assert.rejects(
      runFfmpeg("ffmpeg", [], undefined, { stdin: source() }),
      { message: "FFmpeg ffmpeg input failed: no second frame" },
    );
    assert.deepEqual([children[0]!.kills, children[0]!.input], [["SIGTERM"], [Buffer.of(1)]]);
  });
});
