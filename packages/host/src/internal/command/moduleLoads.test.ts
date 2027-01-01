import assert from "node:assert/strict";
import * as os from "node:os";
import { afterEach, describe, test, vi } from "vitest";

const GUARDED = [
  "@automovie/render",
  "@automovie/exchange",
  "@automovie/compiler",
  "@automovie/geometry",
] as const;

function guardHeavy(): void {
  for (const id of GUARDED)
    vi.doMock(id, () => {
      throw new Error(`eager load of ${id}`);
    });
}

function capture(stream: NodeJS.WriteStream): string[] {
  const writes: string[] = [];
  vi.spyOn(stream, "write").mockImplementation(((
    chunk: string | Uint8Array,
  ): boolean => {
    writes.push(typeof chunk === "string" ? chunk : Buffer.from(chunk).toString());
    return true;
  }) as never);
  return writes;
}

describe("Host command dispatch module loads", () => {
  afterEach(() => {
    vi.resetModules();
    for (const id of GUARDED) vi.doUnmock(id);
    vi.restoreAllMocks();
  });

  test("help prints command records without loading implementations or optional peers", async () => {
    vi.resetModules();
    guardHeavy();
    const stdout = capture(process.stdout);
    const signals = [process.rawListeners("SIGINT"), process.rawListeners("SIGTERM")];
    const { run } = await import("../../commandLine/run");
    assert.equal(await run(["node", "automovie", "--help"], process.cwd(), "bin"), 0);
    const text: string = stdout.join("");
    assert.match(text, /Production commands:/u);
    assert.match(text, /doctor/u);
    assert.match(text, /render/u);
    assert.match(text, /cache/u);
    stdout.length = 0;
    assert.equal(await run(["node", "automovie", "cache", "--help"], process.cwd(), "bin"), 0);
    assert.match(stdout.join(""), /cache/u);
    assert.deepEqual(
      [process.rawListeners("SIGINT"), process.rawListeners("SIGTERM")],
      signals,
    );
  });

  test("a failed command dispatch leaves help and later dispatch usable without adding listeners", async () => {
    vi.resetModules();
    guardHeavy();
    const stdout = capture(process.stdout);
    const signals = [process.rawListeners("SIGINT"), process.rawListeners("SIGTERM")];
    const { run } = await import("../../commandLine/run");
    await assert.rejects(
      run(["node", "automovie", "unknown-command"], process.cwd(), "bin"),
      { message: 'Unknown command "unknown-command". See automovie --help.' },
    );
    assert.deepEqual(
      [process.rawListeners("SIGINT"), process.rawListeners("SIGTERM")],
      signals,
    );
    assert.equal(await run(["node", "automovie", "--help"], process.cwd(), "bin"), 0);
    assert.match(stdout.join(""), /Production commands:/u);
    assert.deepEqual(
      [process.rawListeners("SIGINT"), process.rawListeners("SIGTERM")],
      signals,
    );
  });

  test("a real doctor command graph reaches the guarded dependency and cleans up listeners", async () => {
    vi.resetModules();
    guardHeavy();
    const stdout = capture(process.stdout);
    const signals = [process.rawListeners("SIGINT"), process.rawListeners("SIGTERM")];
    const { run } = await import("../../commandLine/run");
    await assert.rejects(
      run(["node", "automovie", "doctor"], os.tmpdir(), "bin"),
      (error: unknown) => {
        const cause = error instanceof Error ? error.cause : undefined;
        const causeMessage = cause instanceof Error
          ? cause.message
          : typeof cause === "string" ? cause : "";
        const message = error instanceof Error ? `${error.message} ${causeMessage}` : String(error);
        assert.match(message, /eager load of @automovie\//u);
        return true;
      },
    );
    assert.equal(stdout.join(""), "");
    assert.deepEqual(
      [process.rawListeners("SIGINT"), process.rawListeners("SIGTERM")],
      signals,
    );
  });
});
