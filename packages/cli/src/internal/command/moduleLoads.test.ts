import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { findPackageJSON } from "node:module";
import { pathToFileURL } from "node:url";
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

async function withCwd(root: string, run: () => Promise<void>): Promise<void> {
  const previous: string = process.cwd();
  process.chdir(root);
  try {
    await run();
  } finally {
    process.chdir(previous);
  }
}

function manifestVersion(): string {
  const file: string = findPackageJSON(pathToFileURL(__filename))!;
  const manifest = JSON.parse(fs.readFileSync(file, "utf8")) as { readonly version?: unknown };
  assert.equal(typeof manifest.version, "string");
  return manifest.version as string;
}

describe("CLI dispatch module loads", () => {
  afterEach(() => {
    vi.resetModules();
    for (const id of GUARDED) vi.doUnmock(id);
    vi.restoreAllMocks();
  });

  test("version prints the actual manifest version without loading the SDK or a production host", async () => {
    vi.resetModules();
    guardHeavy();
    const stdout = capture(process.stdout);
    const { AutoMovieCliCommand } = await import("../../command/AutoMovieCliCommand");
    assert.equal(await AutoMovieCliCommand.run(["node", "automovie", "--version"]), 0);
    assert.equal(stdout.join("").trim(), manifestVersion());
  });

  test("help resolves without an installed host or SDK modules", async () => {
    vi.resetModules();
    guardHeavy();
    const stdout = capture(process.stdout);
    const { AutoMovieCliCommand } = await import("../../command/AutoMovieCliCommand");
    await withRoot(async (root: string): Promise<void> => {
      await withCwd(root, async (): Promise<void> => {
        assert.equal(await AutoMovieCliCommand.run(["node", "automovie", "--help"]), 0);
      });
    });
    assert.ok(stdout.join("").length > 0);
  });

  test("a rejected flag reports failure and a later version still succeeds", async () => {
    vi.resetModules();
    guardHeavy();
    const stdout = capture(process.stdout);
    const stderr = capture(process.stderr);
    const { AutoMovieCliCommand } = await import("../../command/AutoMovieCliCommand");
    assert.equal(await AutoMovieCliCommand.run(["node", "automovie", "--version", "extra"]), 1);
    assert.match(stderr.join(""), /--version must be the only argument\./u);
    assert.equal(stdout.join(""), "");
    assert.equal(await AutoMovieCliCommand.run(["node", "automovie", "--version"]), 0);
    assert.equal(stdout.join("").trim(), manifestVersion());
  });

  test("a real create command runs through its external file boundary with SDK guards active", async () => {
    vi.resetModules();
    guardHeavy();
    capture(process.stdout);
    const { AutoMovieCliCommand } = await import("../../command/AutoMovieCliCommand");
    await withRoot(async (root: string): Promise<void> => {
      const directory: string = path.join(root, "film");
      await withCwd(root, async (): Promise<void> => {
        assert.equal(
          await AutoMovieCliCommand.run(["node", "automovie", "create", directory, "--name", "demo-film"]),
          0,
        );
      });
      const manifest = JSON.parse(fs.readFileSync(path.join(directory, "package.json"), "utf8")) as {
        readonly name?: unknown;
      };
      assert.equal(manifest.name, "demo-film");
      assert.ok(fs.readdirSync(directory).length > 1);
    });
  });
});
