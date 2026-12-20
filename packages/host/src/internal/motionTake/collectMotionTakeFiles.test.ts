import type { IMotionTakeGraph } from "./IMotionTakeGraph";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import { collectMotionTakeFiles } from "./collectMotionTakeFiles";

/** The cli package's own esbuild, linked into each temporary production. */
const ESBUILD: string = path.resolve(
  __dirname,
  "../../../node_modules/esbuild",
);

const FILM: string = [
  'import * as fs from "node:fs";',
  'import { AutoMovieGeometryText } from "@automovie/geometry";',
  'import fp from "lodash/fp";',
  'import { value } from "./util";',
  "export const film = [fs, AutoMovieGeometryText, fp, value];",
  "",
].join("\n");

describe("collectMotionTakeFiles", () => {
  test("hashes the entry, its local imports and the TypeScript config, and names installed packages", async () => {
    await withProduction(async (root: string): Promise<void> => {
      await fs.writeFile(path.join(root, "src", "film.ts"), FILM);
      await fs.writeFile(
        path.join(root, "src", "util.ts"),
        "export const value = 1;\n",
      );
      const collected: IMotionTakeGraph = await collectMotionTakeFiles(
        root,
        "src/film.ts",
      );
      assert.deepEqual(collected.files, [
        { path: "src/film.ts", sha256: sha256(FILM) },
        { path: "src/util.ts", sha256: sha256("export const value = 1;\n") },
        { path: "tsconfig.json", sha256: sha256("{}\n") },
      ]);
      // Builtins are no package; a subpath names its package.
      assert.deepEqual(collected.packages, [
        { name: "@automovie/geometry", issuer: "src/film.ts" },
        { name: "lodash", issuer: "src/film.ts" },
      ]);
      // The extensionless spelling maps to the measured file.
      assert.deepEqual(
        collected.imports,
        new Map([
          [
            path.join(root, "src", "film.ts"),
            new Map([["./util", path.join(root, "src", "util.ts")]]),
          ],
        ]),
      );
    });
  });

  test("refuses an import the resolver cannot account for", async () => {
    await withProduction(async (root: string): Promise<void> => {
      await fs.writeFile(
        path.join(root, "src", "film.ts"),
        "export const load = (name: string) => import(name);\n",
      );
      await assert.rejects(collectMotionTakeFiles(root, "src/film.ts"));
    });
  });

  test("refuses an entry outside the production", async () => {
    await withProduction(async (root: string): Promise<void> => {
      const outside: string = `${root}-outside.ts`;
      await fs.writeFile(outside, "export {};\n");
      try {
        const reference: string = `../${path.basename(outside)}`;
        await assert.rejects(collectMotionTakeFiles(root, reference), {
          message: `Motion take path escapes the production: ${reference}`,
        });
      } finally {
        await fs.rm(outside);
      }
    });
  });
});

function sha256(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

async function withProduction(
  run: (root: string) => Promise<void>,
): Promise<void> {
  const root: string = await fs.realpath(
    await fs.mkdtemp(path.join(os.tmpdir(), "automovie-take-files-")),
  );
  try {
    await fs.writeFile(
      path.join(root, "package.json"),
      '{"name":"film","type":"module"}',
    );
    await fs.writeFile(path.join(root, "tsconfig.json"), "{}\n");
    await fs.mkdir(path.join(root, "src"));
    await fs.mkdir(path.join(root, "node_modules"));
    await fs.symlink(
      await fs.realpath(ESBUILD),
      path.join(root, "node_modules", "esbuild"),
      "junction",
    );
    await run(root);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
}
