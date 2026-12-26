import type * as Esbuild from "esbuild";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import { bundlePageArchivePreparation } from "./bundlePageArchivePreparation";
import { loadProductionEsbuild } from "./loadProductionEsbuild";

describe("bundlePageArchivePreparation", (): void => {
  // A capture production brings its own esbuild through vite, in another version
  // than the host's. A plugin that one of them takes may stop the other.
  test.each(["host", "human"])("each stage gets the digest of its own code, by the esbuild of %s", async (owner: string): Promise<void> => {
    const esbuild: typeof Esbuild = loadProductionEsbuild(path.resolve(__dirname, "../../../..", owner));
    const root: string = fs.mkdtempSync(path.join(os.tmpdir(), "automovie-stages-"));
    const write = (name: string, text: string): void => fs.writeFileSync(path.join(root, name), text);
    try {
      write("prepare.ts", `import { cut } from "./cut";\nexport const prepareArchive = () => cut(1);\n`);
      write("cut.ts", `export const cut = (x: number): number => x + 1;\n`);
      write("sew.ts", `export const sewCloth = (x: number): number => x * 2;\n`);
      assert.deepEqual(await readPrograms(esbuild, root), {}, "a preparation without a list of stages");

      write("prepare.stages.ts", `export { cut } from "./cut";\nexport { sewCloth as sew } from "./sew";\n`);
      const first: Record<string, string> = await readPrograms(esbuild, root);
      assert.deepEqual(Object.keys(first).sort(), ["cut", "sew"]);

      write("sew.ts", `export const sewCloth = (x: number): number => x * 3;\n`);
      const second: Record<string, string> = await readPrograms(esbuild, root);
      assert.equal(second["cut"], first["cut"]);
      assert.notEqual(second["sew"], first["sew"]);

      const told: Set<string> = new Set();
      await bundlePageArchivePreparation(esbuild, root, path.join(root, "prepare.ts"), "sentinel:", (files) =>
        files.forEach((file) => told.add(path.relative(root, file))));
      for (const name of ["prepare.ts", "prepare.stages.ts", "cut.ts", "sew.ts"]) assert.ok(told.has(name), name);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});

/** Bundle the preparation in `root` and read the digests that its script starts with. */
async function readPrograms(esbuild: typeof Esbuild, root: string): Promise<Record<string, string>> {
  const script: string = await bundlePageArchivePreparation(
    esbuild,
    root,
    path.join(root, "prepare.ts"),
    "sentinel:",
  );
  const start: RegExpExecArray | null = /module\.exports\.start\((\{.*\})\);\n$/u.exec(script);
  assert.ok(start);
  return JSON.parse(start[1]!) as Record<string, string>;
}
