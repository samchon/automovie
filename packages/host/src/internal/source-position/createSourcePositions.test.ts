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

describe("createSourcePositions", () => {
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
