import assert from "node:assert/strict";
import * as fs from "node:fs";
import { createRequire } from "node:module";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";
import { pathToFileURL } from "node:url";

import { AutoMovieHostProduction } from "../../../production/AutoMovieHostProduction";
import { importProductionCheckEntry } from "../../production-check/importProductionCheckEntry.mjs";
import { withProductionImports } from "./withProductionImports";

describe("withProductionImports", () => {
  test("the public importModule resolves an absolute entry and propagates a missing dependency", async () => {
    await withProduction(async (root) => {
      const entry = path.join(root, "public entry.mjs");
      const missing = path.join(root, "missing.mjs");
      fs.writeFileSync(entry, 'export { answer } from "./typed";');
      fs.writeFileSync(path.join(root, "typed.ts"), "export const answer: number = 31;");
      fs.writeFileSync(missing, 'export { answer } from "./absent";');
      const loaded = await AutoMovieHostProduction.importModule<{ answer: number }>(root, entry);
      assert.equal(loaded.answer, 31);
      await assert.rejects(AutoMovieHostProduction.importModule(root, missing), { code: "ERR_MODULE_NOT_FOUND" });
    });
  });

  test("resolves an admitted specifier of its importing file to the admitted path during the load only", async () => {
    await withProduction(async (root: string): Promise<void> => {
      const entry: string = path.join(root, "entry.mjs");
      const target: string = path.join(root, "target.mjs");
      fs.writeFileSync(entry, 'export { value } from "automovie-admitted-peer";\n');
      fs.writeFileSync(target, "export const value = 42;\n");
      const imports: ReadonlyMap<string, ReadonlyMap<string, string>> = new Map([
        [entry, new Map([["automovie-admitted-peer", target]])],
      ]);
      const loaded = (await withProductionImports(
        root,
        (): Promise<unknown> => importProductionCheckEntry(pathToFileURL(entry).href + "?admitted"),
        imports,
      )) as { value: number };
      assert.equal(loaded.value, 42);
      // Once the load ends, the hook is gone and the bare name fails again.
      const second: string = path.join(root, "second.mjs");
      fs.writeFileSync(second, 'export { value } from "automovie-admitted-peer";\n');
      await assert.rejects(importProductionCheckEntry(pathToFileURL(second).href), { code: "ERR_MODULE_NOT_FOUND" });
    });
  });

  test("resolves an extensionless relative TypeScript import inside the production", async () => {
    await withProduction(async (root: string): Promise<void> => {
      const entry: string = path.join(root, "entry.mjs");
      fs.writeFileSync(entry, 'export { value } from "./value";\n');
      fs.writeFileSync(path.join(root, "value.ts"), "export const value: number = 7;\n");
      const loaded = (await withProductionImports(
        root,
        (): Promise<unknown> => importProductionCheckEntry(pathToFileURL(entry).href),
      )) as { value: number };
      assert.equal(loaded.value, 7);
    });
  });

  test("resolves an extensionless import when the production root is named through a link", async () => {
    await withProduction(async (root: string): Promise<void> => {
      const real: string = path.join(root, "production");
      fs.mkdirSync(real);
      fs.writeFileSync(path.join(real, "entry.mjs"), 'export { value } from "./value";\n');
      fs.writeFileSync(path.join(real, "value.ts"), "export const value: number = 3;\n");
      const alias: string = path.join(root, "alias");
      fs.symlinkSync(real, alias, "junction");
      try {
        // Node reports the entry by its real path, outside the alias spelling.
        const loaded = (await withProductionImports(
          alias,
          (): Promise<unknown> => importProductionCheckEntry(pathToFileURL(path.join(alias, "entry.mjs")).href),
        )) as { value: number };
        assert.equal(loaded.value, 3);
      } finally {
        fs.unlinkSync(alias);
      }
    });
  });

  test("compiles a JSX source with the production's esbuild", async () => {
    await withProduction(async (root: string): Promise<void> => {
      fs.writeFileSync(path.join(root, "package.json"), '{"type":"module"}\n');
      fs.mkdirSync(path.join(root, "node_modules"));
      fs.symlinkSync(
        path.dirname(
          createRequire(__filename).resolve("esbuild/package.json"),
        ),
        path.join(root, "node_modules", "esbuild"),
        "junction",
      );
      const entry: string = path.join(root, "entry.mjs");
      fs.writeFileSync(entry, 'export { value } from "./Panel";\n');
      fs.writeFileSync(
        path.join(root, "Panel.tsx"),
        "/** @jsx tag */\nconst tag = (name: string): string => name;\nexport const value: string = <p />;\n",
      );
      const loaded = (await withProductionImports(
        root,
        (): Promise<unknown> => importProductionCheckEntry(pathToFileURL(entry).href),
      )) as { value: string };
      assert.equal(loaded.value, "p");
    });
  });

  test("tells each declaration where it stands when the production has Vite", async () => {
    await withProduction(async (root: string): Promise<void> => {
      fs.writeFileSync(path.join(root, "package.json"), '{"type":"module"}\n');
      fs.mkdirSync(path.join(root, "node_modules"));
      fs.symlinkSync(
        path.dirname(createRequire(__filename).resolve("vite/package.json")),
        path.join(root, "node_modules", "vite"),
        "junction",
      );
      const entry: string = path.join(root, "beat.ts");
      fs.writeFileSync(
        entry,
        'const declare = (value: object): object => value;\nexport const walk: object = declare({ id: "walk" });\n',
      );
      const loaded = (await withProductionImports(
        root,
        (): Promise<unknown> => importProductionCheckEntry(pathToFileURL(entry).href),
      )) as { walk: object };
      assert.deepEqual(loaded.walk, {
        id: "walk",
        location: { file: "beat.ts", line: 2, column: 37 },
      });
    });
  });

  test("removes its hook when the load rejects", async () => {
    await withProduction(async (root: string): Promise<void> => {
      await assert.rejects(
        withProductionImports(root, async (): Promise<never> => {
          throw new Error("load failed");
        }),
        /load failed/u,
      );
      const entry: string = path.join(root, "after.mjs");
      fs.writeFileSync(entry, 'export { value } from "./value";\n');
      fs.writeFileSync(path.join(root, "value.ts"), "export const value = 1;\n");
      await assert.rejects(importProductionCheckEntry(pathToFileURL(entry).href), { code: "ERR_MODULE_NOT_FOUND" });
    });
  });
});

async function withProduction(run: (root: string) => Promise<void>): Promise<void> {
  const root: string = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "automovie-hooks-")));
  try {
    await run(root);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
