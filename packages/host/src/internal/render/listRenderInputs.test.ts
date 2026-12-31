import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import { syncBuiltinESMExports } from "node:module";
import * as os from "node:os";
import nodePath, * as path from "node:path";
import { describe, test, vi } from "vitest";

import { hashText } from "../file/hashText";
import { createRenderIdentityReader } from "./createRenderIdentityReader";
import { listRenderInputs } from "./listRenderInputs";

describe("listRenderInputs", () => {
  test("tracks same-size edits and missing imports without certifying callback inputs", async () => {
    await withProduction(async (root) => {
      const read = createRenderIdentityReader({ root, env: {}, outputs: ["media/automovie"] });
      const source = path.join(root, "src", "film.ts");
      const helper = path.join(root, "src", "helper.ts");
      const first = await read();
      await fs.writeFile(source, "move");
      const moved = await read();
      assert.notEqual(moved.identity, first.identity);
      assert.equal(moved.files.get("src/film.ts"), hashText("move"));
      await fs.writeFile(helper, "zoom");
      const added = await read();
      assert.notEqual(added.identity, moved.identity);
      await fs.writeFile(helper, "pull");
      const edited = await read();
      assert.notEqual(edited.identity, added.identity);
      await fs.unlink(helper);
      await fs.writeFile(source, "film");
      assert.equal((await read()).identity, first.identity);
      assert.equal(first.environment, null);
      assert.equal(edited.environment, null);
    });
  });

  test("Classify render inputs before hashing and use one capture props snapshot", async () => {
    for (const n of [8, 16]) await withProduction(async (root) => {
      for (let i = 0; i < n; ++i) await fs.mkdir(path.join(root, "src", String(i)));
      const probes: string[] = [];
      const rows = await listRenderInputs(root, [path.join(root, "media", "automovie")], async (file) => {
        probes.push(file);
        return (await fs.stat(file)).isFile() ? hashText(await fs.readFile(file, "utf8")) : null;
      });
      assert.deepEqual(rows, [["media/sky.bin", hashText("sky")], ["src/film.ts", hashText("film")]]);
      assert.equal(probes.length, 2);
    });
  });

  test("hashes code and assets, and no package or output", async () => {
    await withProduction(async (root: string): Promise<void> => {
      assert.deepEqual(
        await listRenderInputs(root, [path.join(root, "media", "automovie")]),
        [
          ["media/sky.bin", hashText("sky")],
          ["src/film.ts", hashText("film")],
        ],
      );
    });
  });

  test("compares the outputs with the production once, not with every file", async () => {
    await withProduction(async (root: string): Promise<void> => {
      for (let i: number = 0; i < 40; ++i)
        await fs.writeFile(path.join(root, "src", `beat-${i}.ts`), String(i));
      const outputs: readonly string[] = [
        path.join(root, "media", "automovie"),
        path.join(root, "absent"),
        path.dirname(root),
      ];
      const relative = vi.spyOn(nodePath, "relative");
      syncBuiltinESMExports();
      try {
        const rows = await listRenderInputs(root, outputs);
        assert.equal(rows.length, 42);
        assert.ok(rows.every(([file]): boolean => !file.startsWith("media/automovie")));
        assert.equal(relative.mock.calls.length, outputs.length);
      } finally {
        relative.mockRestore();
        syncBuiltinESMExports();
      }
      // Windows gives one folder to every case of its name.
      const other: string = path.join(root, "media", "AUTOMOVIE");
      assert.equal(
        (await listRenderInputs(root, [other])).some(([file]): boolean => file.startsWith("media/automovie")),
        process.platform !== "win32",
      );
    });
  });

  test("shows a changed asset, and keeps an output folder that holds the production", async () => {
    await withProduction(async (root: string): Promise<void> => {
      const before = await listRenderInputs(root, [root]);
      assert.equal(before.length, 3);
      await fs.writeFile(path.join(root, "media", "sky.bin"), "skies");
      const after = await listRenderInputs(root, [root]);
      assert.deepEqual(
        after.filter(([file]): boolean => file === "media/sky.bin"),
        [["media/sky.bin", hashText("skies")]],
      );
      assert.deepEqual(
        after.filter(([file]): boolean => file !== "media/sky.bin"),
        before.filter(([file]): boolean => file !== "media/sky.bin"),
      );
    });
  });
});

async function withProduction(
  run: (root: string) => Promise<void>,
): Promise<void> {
  const root: string = await fs.mkdtemp(
    path.join(os.tmpdir(), "automovie-render-inputs-"),
  );
  try {
    for (const [file, text] of [
      ["src/film.ts", "film"],
      ["media/sky.bin", "sky"],
      ["media/automovie/film.mp4", "written"],
      ["node_modules/part/index.js", "package"],
      [".git/HEAD", "ref"],
    ] as const) {
      await fs.mkdir(path.dirname(path.join(root, file)), { recursive: true });
      await fs.writeFile(path.join(root, file), text);
    }
    await run(root);
  } finally {
    await fs.rm(root, { recursive: true });
  }
}
