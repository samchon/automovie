import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { pathToFileURL } from "node:url";
import { test, vi } from "vitest";

import { throwsError } from "../../assertions/throwsError.ts";
import { bundleTests } from "./bundleTests.ts";
import { writeLocations } from "./writeLocations.ts";

/** Writes one source below a folder of the test. */
type IWriter = (name: string, lines: readonly string[]) => string;

/** Lends a folder of its own to one test. */
async function inFolder(
  run: (root: string, write: IWriter) => Promise<void>,
): Promise<void> {
  const root: string = fs.realpathSync(
    fs.mkdtempSync(path.join(os.tmpdir(), "beside-")),
  );
  try {
    await run(root, (name: string, lines: readonly string[]): string => {
      const file: string = path.join(root, name);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, lines.join("\n"));
      return file;
    });
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

test("a source that several bundled files share finds what lies beside it after one pass", (): Promise<void> =>
  inFolder(async (root: string, write: IWriter): Promise<void> => {
    write("deep/data.cjs", ["module.exports = 7;"]);
    write("deep/shared.ts", [
      'const name: string = "./data.cjs";',
      "export const read = {",
      "  data: require(name),",
      "  at: require.resolve(name),",
      "  folder:",
      "    __dirname,",
      '  text: "__dirname",',
      "};",
    ]);
    const entries: readonly string[] = ["one", "two"].map((
      name: string,
    ): string =>
      write(`${name}.ts`, ['import { read } from "./deep/shared";', `export const ${name} = { read, folder: __dirname };`]),
    );
    const told: string[] = [];
    const bundled: Map<string, string> = await bundleTests(
      process.cwd(),
      entries,
      path.join(root, "out"),
      (line: string): void => void told.push(line),
    );
    const read = { data: 7, at: path.join(root, "deep", "data.cjs"), folder: path.join(root, "deep"), text: "__dirname" };
    for (const [index, name] of ["one", "two"].entries()) {
      const loaded: Record<string, unknown> = await import(pathToFileURL(bundled.get(entries[index]!)!).href);
      assert.deepEqual(loaded[name], { read, folder: root });
    }
    assert.equal(told.length, 1);
  }));

test("a source requires an installed package by the form it has for require, beside an import of it", (): Promise<void> =>
  inFolder(async (root: string, write: IWriter): Promise<void> => {
    // The bundle leaves the names to Node that this package declares.
    const name: string = "minimatch";
    write(`node_modules/${name}/package.json`, [
      JSON.stringify({ name, exports: { import: "./import.mjs", require: "./require.cjs" } }),
    ]);
    write(`node_modules/${name}/import.mjs`, ['export const form = "import";']);
    const required: string = write(`node_modules/${name}/require.cjs`, ['exports.form = "require";']);
    const entry: string = write("entry.ts", [
      `import { form } from "${name}";`,
      "export const read = {",
      "  imported: form,",
      `  required: require("${name}").form,`,
      `  at: require.resolve("${name}"),`,
      "};",
    ]);
    const bundled: Map<string, string> = await bundleTests(process.cwd(), [entry], path.join(root, "out"));
    const loaded: Record<string, unknown> = await import(pathToFileURL(bundled.get(entry)!).href);
    assert.deepEqual(loaded["read"], { imported: "import", required: "require", at: required });
  }));

test.each([8, 16])("Reject vacuous readers recounted implementation details and unrelated exceptions (%i markers)", (count) =>
  inFolder(async (root, write) => {
    const line = (token: string): string => "export default [" + Array.from({ length: count }, () => token).join(",") + "];";
    const source = line("__automovieFilename");
    const file = write("packed.mjs", [source]);
    // A missing map must identify this bundle. An unrelated failure is no proof.
    const reason = ["ENOENT", file + ".map"];
    assert.equal(throwsError(() => writeLocations(root), reason), true);
    assert.equal(throwsError(() => { throw new TypeError(file); }, reason), false);
    write("packed.mjs.map", [JSON.stringify({
      version: 3, sources: ["entry.ts"], names: [], mappings: "AAAA",
    })]);
    const indexOf = String.prototype.indexOf;
    let visited = 0;
    const scan = vi.spyOn(String.prototype, "indexOf").mockImplementation(function (
      this: string, value: string, from = 0,
    ): number {
      const at = indexOf.call(this, value, from);
      if (this === source && value === "\n") visited += (at < 0 ? source.length : at + 1) - from;
      return at;
    });
    try {
      // Replay the former per-marker newline search to calibrate the counter.
      for (let i = 0; i < count; ++i) source.indexOf("\n", 0);
      assert.equal(visited, count * source.length);
      visited = 0;
      writeLocations(root);
    } finally {
      scan.mockRestore();
    }
    assert.ok(visited <= source.length, String(visited));
    assert.equal(fs.readFileSync(file, "utf8"), line(JSON.stringify(path.join(root, "entry.ts"))));
    const loaded = await import(pathToFileURL(file).href);
    assert.deepEqual(loaded.default, Array.from({ length: count }, () => path.join(root, "entry.ts")));
  }));

test("rewrites markers without splitting the bundle into every line", (): Promise<void> =>
  inFolder(async (root: string, write: IWriter): Promise<void> => {
    const padding: string[] = Array.from(
      { length: 80 },
      (_: unknown, i: number): string => `export const v${i} = ${i};`,
    );
    const entry: string = write("many.ts", [
      ...padding,
      "export const dir = __dirname;",
      "export const file = __filename;",
    ]);
    const out: string = path.join(root, "out");
    const bundled: Map<string, string> = await bundleTests(process.cwd(), [entry], out);
    // Restore markers in the built bundle to measure writeLocations directly.
    const builtFile: string = bundled.get(entry)!;
    const original: string = fs.readFileSync(builtFile, "utf8");
    const replacedDir: string = JSON.stringify(root);
    const replacedFile: string = JSON.stringify(entry);
    const restored: string = original
      .replace(replacedDir, "__automovieDirname")
      .replace(replacedFile, "__automovieFilename");
    assert.notEqual(restored, original);
    fs.writeFileSync(builtFile, restored);
    const split = vi.spyOn(String.prototype, "split");
    try {
      writeLocations(out);
      const newlineSplits: number = split.mock.calls.filter(
        ([sep]: readonly unknown[]): boolean => sep === "\n",
      ).length;
      assert.equal(newlineSplits, 0);
    } finally {
      split.mockRestore();
    }
    assert.equal(fs.readFileSync(builtFile, "utf8"), original);
  }));
