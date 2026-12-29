import assert from "node:assert/strict";

import { AutoMovieHostFfmpeg } from "../src/ffmpeg/AutoMovieHostFfmpeg";
import { runHostCommand } from "../src/internal/command/runHostCommand";

/** Exercise the actual child and its three pipes outside the unit test worker. */
async function interruptEncoder(): Promise<void> {
  const prior = process.rawListeners("SIGINT");
  const priorTerm = process.rawListeners("SIGTERM");
  let pid: number | undefined;
  let received = "";
  let released = false;
  const frame = Buffer.alloc(64 * 1024);
  async function* frames(): AsyncIterable<Uint8Array> {
    try {
      while (true) yield frame;
    } finally {
      released = true;
    }
  }
  // Read the first frame, then stop consuming input so the writer must unwind.
  const child = [
    'process.stdin.once("data", () => {',
    '  process.stdin.pause();',
    '  process.stderr.write("encoding");',
    '  process.stdout.write(process.pid + "\\n");',
    '});',
    'setTimeout(() => process.exit(2), 15000);',
  ].join("\n");
  await assert.rejects(
    runHostCommand([{
      name: "encode", summary: "Encode a stream.", forms: ["encode"], options: [],
      async run({ signal }) {
        await AutoMovieHostFfmpeg.run(process.execPath, ["-e", child], undefined, {
          signal,
          stdin: frames(),
          stdout(chunk) {
            received += chunk.toString();
            if (pid !== undefined || !received.includes("\n")) return;
            pid = Number(received.trim());
            assert.ok(Number.isSafeInteger(pid) && pid > 0);
            if (process.platform === "win32") {
              // Node cannot send a console Ctrl+C with process.kill on Windows.
              const added = process.rawListeners("SIGINT").filter((fn) => !prior.includes(fn));
              assert.equal(added.length, 1);
              added[0]!.call(process, "SIGINT");
            } else process.kill(process.pid, "SIGINT");
          },
        });
        return 0;
      },
    }], ["node", "automovie", "encode"], process.cwd(), process.execPath),
    (error: unknown): boolean => {
      assert.ok(error instanceof Error && error.cause instanceof Error);
      assert.equal(error.message, "Interrupted by SIGINT.");
      assert.match(error.cause.message, /was stopped$/u);
      return true;
    },
  );
  assert.ok(pid !== undefined);
  assert.throws(() => process.kill(pid!, 0), { code: "ESRCH" });
  assert.ok(released);
  assert.deepEqual(process.rawListeners("SIGINT"), prior);
  assert.deepEqual(process.rawListeners("SIGTERM"), priorTerm);
}

void interruptEncoder().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
