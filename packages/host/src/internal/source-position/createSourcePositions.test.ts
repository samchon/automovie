import * as esbuild from "esbuild";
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

  test("writes the sources that esbuild bundles", async () => {
    await withProduction(true, async (root: string): Promise<void> => {
      const entry: string = path.join(root, "src", "beat.ts");
      fs.writeFileSync(
        entry,
        'const f = (value: object): object => value;\nexport const walk = f({ id: "a" });\n',
      );
      const { outputFiles } = await esbuild.build({
        absWorkingDir: root,
        entryPoints: [entry],
        bundle: true,
        write: false,
        minify: true,
        format: "esm",
        plugins: [createPositionBundlePlugin(createSourcePositions(root))],
      });
      assert.match(
        outputFiles[0]!.text,
        /location:\{file:"src\/beat\.ts",line:2,column:23\}/u,
      );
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
