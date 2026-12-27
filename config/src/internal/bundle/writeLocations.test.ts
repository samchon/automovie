import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { pathToFileURL } from "node:url";
import { test } from "vitest";

import { bundleTests } from "./bundleTests.ts";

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
