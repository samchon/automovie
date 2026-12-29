import type { OnLoadOptions, PluginBuild } from "esbuild";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import { createRequire } from "node:module";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import type { ISourcePositions } from "./ISourcePositions";
import { createPositionBundlePlugin } from "./createPositionBundlePlugin";
import { createPositionPagePlugin } from "./createPositionPagePlugin";
import { createSourcePositions } from "./createSourcePositions";

const SOURCE: string = 'export const walk = f({ id: "a" });';
const WRITTEN: string =
  'export const walk = f({location:{file:"src/beat.ts",line:1,column:23}, id: "a" });';

declare global {
  /** Every text that the stand-in Vite of a test parsed. */
  // eslint-disable-next-line no-var
  var automovieParsed: string[] | undefined;
}

describe("createSourcePositions", () => {
  test("defers production source locations until eligible text", () => {
    withProduction(false, (root: string): void => {
      const positions = createSourcePositions(root);
      for (const file of ["page.css", "node_modules/lib/index.js"])
        assert.equal(positions(path.join(root, file), () => assert.fail(file)), undefined);
      const vite = path.join(root, "node_modules", "vite");
      fs.symlinkSync(
        path.dirname(createRequire(__filename).resolve("vite/package.json")),
        vite,
        "junction",
      );
      try {
        assert.equal(positions(path.join(root, "src", "beat.ts"), () => SOURCE), WRITTEN);
      } finally {
        fs.unlinkSync(vite);
      }
    });
  });
  test("names each source of the production from its root", () => {
    withProduction(true, (root: string): void => {
      const positions: ISourcePositions = createSourcePositions(root);
      const file: string = path.join(root, "src", "beat.ts");
      assert.equal(positions(file, () => SOURCE), WRITTEN);
      assert.equal(positions(file, () => "export const id = 1;"), undefined);
    });
  });

  test("leaves packages, the host's own pages, JSX and files outside unread", () => {
    withProduction(true, (root: string): void => {
      const positions: ISourcePositions = createSourcePositions(root);
      for (const file of [
        path.join(root, "node_modules", "dep", "index.js"),
        path.join(root, "film", "node_modules", "dep", "index.js"),
        path.join(root, "made", "draw", "page.js"),
        path.join(root, "src", "Panel.tsx"),
        path.join(root, "..", "other.ts"),
        "src/beat.ts",
      ])
        assert.equal(
          positions(file, (): string => assert.fail(file)),
          undefined,
        );
    });
  });

  test("leaves every source as it is where Vite is not installed", () => {
    withProduction(false, (root: string): void => {
      const file: string = path.join(root, "src", "beat.ts");
      assert.equal(
        createSourcePositions(root)(file, (): string => assert.fail(file)),
        undefined,
      );
    });
  });

  test("parses a file once for a page and all its bundles, until its text changes", () => {
    withProduction(false, (root: string): void => {
      const vite: string = path.join(root, "node_modules", "vite");
      fs.mkdirSync(vite);
      fs.writeFileSync(path.join(vite, "package.json"), '{"name":"vite","main":"index.js"}');
      // The production's Vite, which tells each text that it parses.
      const real: string = path.dirname(createRequire(__filename).resolve("vite/package.json"));
      fs.writeFileSync(path.join(vite, "index.js"), [
        `const { parseAst } = require(${JSON.stringify(real)});`,
        "exports.parseAst = (code) => { globalThis.automovieParsed.push(code); return parseAst(code); };",
      ].join("\n"));
      const parsed: string[] = (globalThis.automovieParsed = []);
      try {
        const positions: ISourcePositions = createSourcePositions(root);
        const file: string = path.join(root, "src", "beat.ts");
        fs.writeFileSync(file, SOURCE);
        const loads: ((args: { path: string }) => unknown)[] = [];
        for (let bundle: number = 0; bundle < 3; ++bundle)
          void createPositionBundlePlugin(positions).setup({
            onLoad: (_: OnLoadOptions, load: (args: { path: string }) => unknown) => loads.push(load),
          } as unknown as PluginBuild);
        const page = createPositionPagePlugin(root, positions);
        for (const load of loads) assert.deepEqual(load({ path: file }), { contents: WRITTEN, loader: "ts" });
        assert.deepEqual(page.transform(SOURCE, file), { code: WRITTEN, map: null });
        assert.equal(parsed.length, 1);
        // Another text has other lines, and a text that takes no position is kept as well.
        const moved: string = `\n${SOURCE}`;
        const written: string = `\n${WRITTEN.replace("line:1", "line:2")}`;
        for (let time: number = 0; time < 2; ++time)
          assert.deepEqual(page.transform(moved, file), { code: written, map: null });
        const bare: string = path.join(root, "src", "id.ts");
        for (let time: number = 0; time < 2; ++time)
          assert.equal(page.transform("export const id = 1;", bare), undefined);
        assert.equal(parsed.length, 3);
      } finally {
        globalThis.automovieParsed = undefined;
      }
    });
  });

  test("writes the source that Vite names with forward slashes and a query", () => {
    withProduction(true, (root: string): void => {
      const id: string = `${root.split(path.sep).join("/")}/src/beat.ts?t=1`;
      assert.deepEqual(createPositionPagePlugin(root).transform(SOURCE, id), {
        code: WRITTEN,
        map: null,
      });
    });
  });

  test("writes the sources that esbuild loads, as their own language", () => {
    withProduction(true, (root: string): void => {
      const loads: [OnLoadOptions, (args: { path: string }) => unknown][] = [];
      void createPositionBundlePlugin(createSourcePositions(root)).setup({
        onLoad: (options: OnLoadOptions, load: (args: { path: string }) => unknown) => loads.push([options, load]),
      } as unknown as PluginBuild);
      const [[{ filter, namespace }, load]] = loads as [(typeof loads)[0]];
      assert.equal(namespace, "file");
      assert.equal(filter.flags, "", "a Go expression has no flag");
      for (const [name, isTaken] of [["beat.ts", true], ["beat.mjs", true], ["Panel.tsx", false], ["beat.json", false]] as const)
        assert.equal(filter.test(name), isTaken, name);
      const read = (name: string, source: string): unknown => {
        const file: string = path.join(root, "src", name);
        fs.writeFileSync(file, source);
        return load({ path: file });
      };
      assert.deepEqual(read("beat.ts", SOURCE), { contents: WRITTEN, loader: "ts" });
      assert.deepEqual(read("beat.js", SOURCE), { contents: WRITTEN.replace("beat.ts", "beat.js"), loader: "js" });
      assert.equal(read("id.ts", "export const id = 1;"), undefined);
    });
  });
});

/** Run with a production that keeps its cache in `made`. */
function withProduction<T>(vite: boolean, run: (root: string) => T): T {
  const root: string = fs.realpathSync.native(
    fs.mkdtempSync(path.join(os.tmpdir(), "automovie-positions-")),
  );
  const link: string = path.join(root, "node_modules", "vite");
  fs.mkdirSync(path.join(root, "src"));
  fs.mkdirSync(path.dirname(link));
  fs.writeFileSync(
    path.join(root, "package.json"),
    '{"type":"module","automovie":{"layout":{"cache":"made"}}}\n',
  );
  if (vite)
    fs.symlinkSync(
      path.dirname(createRequire(__filename).resolve("vite/package.json")),
      link,
      "junction",
    );
  function remove(): void {
    if (vite) fs.unlinkSync(link);
    fs.rmSync(root, { recursive: true });
  }
  let result: T;
  try {
    result = run(root);
  } catch (error) {
    remove();
    throw error;
  }
  if (result instanceof Promise) return result.finally(remove) as T;
  remove();
  return result;
}
