import assert from "node:assert/strict";
import childProcess from "node:child_process";
import * as fs from "node:fs/promises";
import { createRequire, syncBuiltinESMExports } from "node:module";
import * as os from "node:os";
import * as path from "node:path";
import { afterEach, beforeEach, describe, test, vi } from "vitest";

import type { IDigestCaptureSourceProps } from "./IDigestCaptureSourceProps";
import { digestCaptureSource } from "./digestCaptureSource";

/** Whether Git knows a checkout, and the files that it names, changed against HEAD and untracked. No process starts. */
const git: { checkout: boolean; changed: string[]; untracked: string[] } = { checkout: false, changed: [], untracked: [] };
const asked: (readonly string[])[] = [];

beforeEach((): void => {
  asked.length = 0;
  vi.spyOn(childProcess, "execFile").mockImplementation(((
    program: string,
    args: readonly string[],
    _options: object,
    done: (error: Error | null, stdout: string) => void,
  ): void => {
    assert.equal(program, "git");
    asked.push(args);
    if (!git.checkout) setImmediate(done, new Error("fatal: not a git repository"), "");
    else
      setImmediate(done, null, (args[2] === "diff" ? git.changed : git.untracked)
        .map((name: string): string => name + "\0").join(""));
  }) as never);
  syncBuiltinESMExports();
});

afterEach((): void => {
  vi.restoreAllMocks();
  syncBuiltinESMExports();
});

describe("digestCaptureSource", () => {
  test("returns null outside a git checkout", async () => {
    git.checkout = false;
    await withRoot(async (root: string): Promise<void> => {
      await fs.writeFile(path.join(root, "film.ts"), "export {};\n");
      assert.equal(await digestCaptureSource(props(root)), null);
    });
  });

  test("is stable for one state and names the module the same however it is spelled", async () => {
    await withCheckout(async (root: string): Promise<void> => {
      const clean: string | null = await digestCaptureSource(props(root));
      assert.match(clean ?? "", /^[0-9a-f]{64}$/u);
      assert.equal(await digestCaptureSource(props(root)), clean);
      assert.equal(
        await digestCaptureSource({ ...props(root), module: path.join(root, "src", "film.ts") }),
        clean,
      );
    });
  });

  test("changes with the module, the props text and the backend", async () => {
    await withCheckout(async (root: string): Promise<void> => {
      await fs.writeFile(path.join(root, "a.json"), "{}\n");
      await fs.writeFile(path.join(root, "b.json"), "{}\n");
      await fs.writeFile(path.join(root, "c.json"), '{"x":1}\n');
      const base: IDigestCaptureSourceProps = { ...props(root), props: "a.json" };
      const digests: (string | null)[] = await Promise.all([
        digestCaptureSource(base),
        digestCaptureSource({ ...base, props: null }),
        digestCaptureSource({ ...base, props: "c.json" }),
        digestCaptureSource({ ...base, module: "src/other.ts" }),
        digestCaptureSource({ ...base, backend: "chromium 2" }),
      ]);
      assert.equal(new Set(digests).size, digests.length);
      const propsBytes = await fs.readFile(path.join(root, "a.json"));
      await fs.writeFile(path.join(root, "a.json"), '{"x":2}\n');
      assert.equal(await digestCaptureSource({ ...base, propsBytes }), digests[0]);
      assert.notEqual(await digestCaptureSource(base), digests[0]);
      await fs.writeFile(path.join(root, "a.json"), propsBytes);
      // Only the props text counts, not its file name.
      assert.equal(await digestCaptureSource({ ...base, props: "b.json" }), digests[0]);
    });
  });

  test("covers the bytes of the files that Git names as changed, deleted or untracked", async () => {
    await withCheckout(async (root: string): Promise<void> => {
      const film: string = path.join(root, "src", "film.ts");
      const added: string = path.join(root, "src", "a \u03c0.ts");
      const clean: string | null = await digestCaptureSource(props(root));
      // Against HEAD a staged edit counts as one that is not, and Git leaves out what it ignores.
      assert.deepEqual(asked.map((args: readonly string[]): readonly string[] => args.slice(0, 2)), [["-C", root], ["-C", root]]);
      assert.deepEqual(asked.map((args: readonly string[]): readonly string[] => args.slice(2)), [
        ["diff", "--name-only", "--relative", "-z", "HEAD", "--", "."],
        ["ls-files", "-z", "--others", "--exclude-standard"],
      ]);

      git.changed = ["src/film.ts"];
      await fs.writeFile(film, "export const edited = 1;\n");
      const edited: string | null = await digestCaptureSource(props(root));
      assert.equal(await digestCaptureSource(props(root)), edited);
      await fs.writeFile(film, "export const edited = 2;\n");
      const again: string | null = await digestCaptureSource(props(root));
      await fs.rm(film);
      const deleted: string | null = await digestCaptureSource(props(root));
      git.untracked = ["src/a \u03c0.ts"];
      await fs.writeFile(added, "export {};\n");
      const both: string | null = await digestCaptureSource(props(root));
      assert.equal(new Set([clean, edited, again, deleted, both]).size, 5);

      // The two lists name one set of files, whichever holds a name and in whatever order.
      [git.changed, git.untracked] = [["src/a \u03c0.ts", "src/film.ts"], ["src/film.ts"]];
      assert.equal(await digestCaptureSource(props(root)), both);

      // A file that Git does not name is none of the source, and a clean tree has its first digest again.
      git.changed = git.untracked = [];
      assert.equal(await digestCaptureSource(props(root)), clean);
    });
  });

  test("covers installed SDK runtime files, including packages resolved from a containing workspace", async () => {
    await withCheckout(async (root: string): Promise<void> => {
      const outer: string = path.join(root, "node_modules", "@automovie", "outer");
      // A pnpm install keeps a transitive package beside its dependent only.
      const inner: string = path.join(outer, "node_modules", "@automovie", "inner");
      const production: string = path.join(root, "production");
      await fs.mkdir(path.join(production, "src"), { recursive: true });
      await fs.writeFile(path.join(production, "src", "film.ts"), "export {};\n");
      await fs.writeFile(
        path.join(production, "package.json"),
        '{"name":"film","dependencies":{"@automovie/another":"1.0.0"}}\n',
      );
      await writePackage(path.join(root, "node_modules", "@automovie", "another"), {
        name: "@automovie/another",
        version: "1.0.0",
      });
      await writePackage(outer, {
        name: "@automovie/outer",
        version: "1.0.0",
        main: "index.js",
        exports: { ".": { import: "./index.mjs", default: "./index.js" }, "./lib/*": "./lib/*.js" },
        dependencies: { "@automovie/inner": "1.0.0", other: "1.0.0" },
      });
      await fs.writeFile(path.join(outer, "index.js"), "a");
      await fs.mkdir(path.join(outer, "lib"));
      await fs.writeFile(path.join(outer, "lib", "part.js"), "a");
      const load: NodeJS.Require = createRequire(path.join(production, "package.json"));
      assert.equal(load.resolve("@automovie/outer/lib/part"), path.join(outer, "lib", "part.js"));
      await writePackage(inner, { name: "@automovie/inner", version: "1.0.0", types: "./index.d.ts" });
      await fs.writeFile(path.join(inner, "index.d.ts"), "a");
      const base: string | null = await digestCaptureSource(props(production));

      async function changes(edit: () => Promise<void>, undo: () => Promise<void>): Promise<boolean> {
        await edit();
        const after: string | null = await digestCaptureSource(props(production));
        await undo();
        assert.equal(await digestCaptureSource(props(production)), base);
        return after !== base;
      }
      const write = (file: string, text: string) => (): Promise<void> => fs.writeFile(file, text);

      // A named entry, present or absent, and the version count.
      assert.equal(await changes(write(path.join(outer, "index.js"), "b"), write(path.join(outer, "index.js"), "a")), true);
      assert.equal(
        await changes(write(path.join(outer, "index.mjs"), "a"), () => fs.rm(path.join(outer, "index.mjs"))),
        true,
      );
      const manifest: string = await fs.readFile(path.join(inner, "package.json"), "utf8");
      assert.equal(
        await changes(
          write(path.join(inner, "package.json"), manifest.replace("1.0.0", "1.0.1")),
          write(path.join(inner, "package.json"), manifest),
        ),
        true,
      );
      // The transitive package's entry counts.
      assert.equal(await changes(write(path.join(inner, "index.d.ts"), "b"), write(path.join(inner, "index.d.ts"), "a")), true);
      // A runtime file behind a subpath pattern can still be drawn.
      assert.equal(
        await changes(write(path.join(outer, "lib", "part.js"), "b"), write(path.join(outer, "lib", "part.js"), "a")),
        true,
      );
    });
  });
});

function props(root: string): IDigestCaptureSourceProps {
  return { root, module: "src/film.ts", props: null, backend: "chromium 1" };
}

async function writePackage(folder: string, manifest: object): Promise<void> {
  await fs.mkdir(folder, { recursive: true });
  await fs.writeFile(path.join(folder, "package.json"), JSON.stringify(manifest));
}

/** A folder that Git calls a clean checkout. */
async function withCheckout(run: (root: string) => Promise<void>): Promise<void> {
  await withRoot(async (root: string): Promise<void> => {
    Object.assign(git, { checkout: true, changed: [], untracked: [] });
    await fs.mkdir(path.join(root, "src"));
    await fs.writeFile(path.join(root, "src", "film.ts"), "export {};\n");
    await run(root);
  });
}

async function withRoot(run: (root: string) => Promise<void>): Promise<void> {
  const root: string = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "automovie-source-")));
  try {
    await run(root);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
}
