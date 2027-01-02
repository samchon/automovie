import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { afterEach, describe, test, vi } from "vitest";

import { withTempRoot } from "../test/withTempRoot";

const IMPLEMENTATIONS = ["../doctor/runDoctorCommand", "../render/runRenderCommand"] as const;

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

function guardImplementations(): void {
  for (const id of IMPLEMENTATIONS)
    vi.doMock(id, () => { throw new Error("implementation " + id); });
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
    for (const id of [...GUARDED, ...IMPLEMENTATIONS]) vi.doUnmock(id);
    vi.restoreAllMocks();
  });

  test("help prints command records without loading implementations or optional peers", async () => {
    vi.resetModules();
    guardHeavy();
    guardImplementations();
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

  test.each(["doctor", "render"])("%s alone reaches its own implementation", async (name) => {
    vi.resetModules();
    guardImplementations();
    const signals = [process.rawListeners("SIGINT"), process.rawListeners("SIGTERM")];
    const { run } = await import("../../commandLine/run");
    const target = name === "doctor" ? IMPLEMENTATIONS[0] : IMPLEMENTATIONS[1];
    await assert.rejects(run(["node", "automovie", name], os.tmpdir(), "bin"), (error: unknown) => {
      const cause = error instanceof Error ? error.cause : undefined;
      assert.ok((String(error) + String(cause)).includes("implementation " + target));
      return true;
    });
    assert.deepEqual([process.rawListeners("SIGINT"), process.rawListeners("SIGTERM")], signals);
  });

  test("a real doctor command graph reaches the guarded dependency and cleans up listeners", async () => {
    vi.resetModules();
    guardHeavy();
    const stdout = capture(process.stdout);
    const signals = [process.rawListeners("SIGINT"), process.rawListeners("SIGTERM")];
    const { run } = await import("../../commandLine/run");
    // Doctor resolves Render through Node from the production, outside Vitest's mocks.
    await withTempRoot("automovie-doctor-", async (root) => {
      const folder = path.join(root, "node_modules", "@automovie", "render");
      await fs.mkdir(folder, { recursive: true });
      await fs.writeFile(
        path.join(folder, "package.json"),
        JSON.stringify({ name: "@automovie/render", exports: { ".": "./index.cjs" } }),
      );
      const entry = path.join(folder, "index.cjs");
      await fs.writeFile(entry, 'throw new Error("doctor loaded " + __filename);');
      const resolved = await fs.realpath(entry);
      await assert.rejects(
        run(["node", "automovie", "doctor"], root, "bin"),
        (error: unknown) => {
          assert.ok(error instanceof Error);
          assert.equal(error.message, `Could not load @automovie/render at ${resolved}`);
          const cause = error.cause;
          assert.ok(cause !== null && typeof cause === "object" && "message" in cause);
          assert.equal(cause.message, `doctor loaded ${resolved}`);
          return true;
        },
      );
    });
    assert.equal(stdout.join(""), "");
    assert.deepEqual(
      [process.rawListeners("SIGINT"), process.rawListeners("SIGTERM")],
      signals,
    );
  });
});
