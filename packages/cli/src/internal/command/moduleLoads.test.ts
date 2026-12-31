import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { afterEach, describe, test, vi } from "vitest";

const GUARDED = [
  "@automovie/compiler",
  "@automovie/film",
  "@automovie/human",
  "@automovie/archetypes",
  "@automovie/environments",
  "@automovie/motions",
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

async function withRoot(run: (root: string) => Promise<void>): Promise<void> {
  const root: string = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "automovie-cli-load-")));
  try {
    await run(root);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

describe("CLI dispatch module loads", () => {
  afterEach(() => {
    vi.resetModules();
    for (const id of GUARDED) vi.doUnmock(id);
    vi.restoreAllMocks();
  });

  test("version prints the manifest version without loading the SDK or a production host", async () => {
    vi.resetModules();
    guardHeavy();
    const stdout = capture(process.stdout);
    const { runCliCommand } = await import("./runCliCommand");
    assert.equal(await runCliCommand(["node", "automovie", "--version"], process.cwd()), 0);
    assert.match(stdout.join("").trim(), /^\d+\.\d+\.\d+$/u);
  });

  test("help resolves without an installed host or SDK modules", async () => {
    vi.resetModules();
    guardHeavy();
    const stdout = capture(process.stdout);
    const { runCliCommand } = await import("./runCliCommand");
    await withRoot(async (root: string): Promise<void> => {
      assert.equal(await runCliCommand(["node", "automovie", "--help"], root), 0);
    });
    assert.ok(stdout.join("").length > 0);
  });

  test("a rejected flag reports failure and a later version still succeeds", async () => {
    vi.resetModules();
    guardHeavy();
    const stdout = capture(process.stdout);
    const stderr = capture(process.stderr);
    const { runCliCommand } = await import("./runCliCommand");
    assert.equal(await runCliCommand(["node", "automovie", "--version", "extra"], process.cwd()), 1);
    assert.match(stderr.join(""), /--version must be the only argument\./u);
    assert.equal(stdout.join(""), "");
    assert.equal(await runCliCommand(["node", "automovie", "--version"], process.cwd()), 0);
    assert.match(stdout.join("").trim(), /^\d+\.\d+\.\d+$/u);
  });

  test("a compiler-using graph loads through the same boundary detector", async () => {
    vi.resetModules();
    guardHeavy();
    await assert.rejects(async () => {
      await import("@automovie/compiler");
    }, (error: unknown) => {
      const message = error instanceof Error
        ? `${error.message} ${(error as { cause?: Error }).cause?.message ?? ""}`
        : String(error);
      assert.match(message, /eager load of @automovie\/compiler/u);
      return true;
    });
  });
});
