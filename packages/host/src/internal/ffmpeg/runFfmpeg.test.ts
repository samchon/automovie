import assert from "node:assert/strict";
import * as path from "node:path";
import * as os from "node:os";
import { describe, test } from "vitest";

import { runFfmpeg } from "./runFfmpeg";

/** Node stands in for FFmpeg: a script writes to stdout and stderr and exits. */
const NODE: string = process.execPath;

function script(source: string): string[] {
  return ["-e", source];
}

describe("runFfmpeg", () => {
  test("resolves with the whole error output on an accepted exit", async () => {
    const log: string = await runFfmpeg(
      NODE,
      script('process.stderr.write("probe\\n"); process.stderr.write("done\\n");'),
    );
    assert.equal(log, "probe\ndone\n");
  });

  test("accepts the exit statuses its caller allows", async () => {
    const args: string[] = script('process.stderr.write("no output named"); process.exit(1);');
    assert.equal(
      await runFfmpeg(NODE, args, (code: number | null): boolean => code === 1),
      "no output named",
    );
  });

  test("rejects another status naming the binary, the status and the last log lines", async () => {
    const lines: string = Array.from({ length: 25 }, (_: unknown, index: number): string => "line " + index).join("\\n");
    await assert.rejects(
      runFfmpeg(NODE, script(`process.stderr.write("${lines}\\n"); process.exit(3);`)),
      (error: Error): boolean => {
        assert.equal(
          error.message,
          `FFmpeg ${NODE} exited with 3:\n` +
            Array.from({ length: 20 }, (_: unknown, index: number): string => "line " + (index + 5)).join("\n"),
        );
        return true;
      },
    );
  });

  test("streams each output to its consumer while still collecting the log", async () => {
    const stdout: Buffer[] = [];
    const stderr: string[] = [];
    const log: string = await runFfmpeg(
      NODE,
      script('process.stdout.write(Buffer.from([0, 255, 7])); process.stderr.write("frame");'),
      undefined,
      {
        stdout: (chunk: Buffer): void => {
          stdout.push(chunk);
        },
        stderr: (chunk: string): void => {
          stderr.push(chunk);
        },
      },
    );
    assert.deepEqual([...Buffer.concat(stdout)], [0, 255, 7]);
    assert.equal(stderr.join(""), "frame");
    assert.equal(log, "frame");
  });

  test("stops the process at the first consumer failure and rejects with it after the close", async () => {
    let calls: number = 0;
    await assert.rejects(
      runFfmpeg(
        NODE,
        script('process.stdout.write("a"); setInterval(() => process.stdout.write("b"), 5);'),
        undefined,
        {
          stdout: (): void => {
            calls += 1;
            throw new Error("too much PCM");
          },
        },
      ),
      (error: Error): boolean => {
        assert.equal(error.message, `FFmpeg ${NODE} stdout consumer failed: too much PCM`);
        assert.equal((error.cause as Error).message, "too much PCM");
        return true;
      },
    );
    assert.equal(calls, 1);
  });

  test("stops the child and rejects promptly when output.signal aborts", async () => {
    const controller: AbortController = new AbortController();
    const running: Promise<string> = runFfmpeg(
      NODE,
      script('process.stderr.write("ready\\n"); setInterval(() => {}, 1000);'),
      undefined,
      {
        signal: controller.signal,
        stderr: (chunk: string): void => {
          if (chunk.includes("ready")) controller.abort();
        },
      },
    );
    await assert.rejects(running, (error: Error): boolean => {
      assert.equal(error.message, `FFmpeg ${NODE} was stopped`);
      return true;
    });

    const aborted: AbortController = new AbortController();
    aborted.abort();
    await assert.rejects(
      runFfmpeg(NODE, script("setInterval(() => {}, 1000);"), undefined, {
        signal: aborted.signal,
      }),
      (error: Error): boolean => {
        assert.equal(error.message, `FFmpeg ${NODE} was stopped`);
        return true;
      },
    );
  });

  test("rejects a binary that does not start", async () => {
    const missing: string = path.join(os.tmpdir(), "automovie-no-ffmpeg-" + process.pid);
    await assert.rejects(runFfmpeg(missing, []), (error: Error): boolean => {
      assert.equal(error.message, `FFmpeg ${missing} did not start`);
      return true;
    });
  });
});
