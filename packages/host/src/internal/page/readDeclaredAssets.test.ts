import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import { readDeclaredAssets } from "./readDeclaredAssets";

/** Read the records of a project with the given files, and tell what was loaded. */
async function read(
  files: Readonly<Record<string, string>>,
  load: () => Record<string, unknown>,
): Promise<{ root: string; loaded: string[]; result: PromiseSettledResult<ReadonlyMap<string, string>> }> {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), "automovie-records-"));
  const loaded: string[] = [];
  try {
    for (const [name, text] of Object.entries(files)) {
      fs.mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
      fs.writeFileSync(path.join(root, name), text);
    }
    const [result] = await Promise.allSettled([
      readDeclaredAssets(root, {
        ssrLoadModule: async (url: string): Promise<Record<string, unknown>> => {
          loaded.push(url);
          return load();
        },
      }),
    ]);
    return { root, loaded, result };
  } finally {
    fs.rmSync(root, { recursive: true });
  }
}

/** The address under which the page server runs a file, with its path as it is on the disk. */
function addressOf(root: string, name: string): string {
  return `/@fs/${path.join(root, name).replaceAll("\\", "/").replace(/^\//u, "")}`;
}

describe("readDeclaredAssets", (): void => {
  test("runs the module that the layout names, and of records with one path takes the last", async (): Promise<void> => {
    const assets: object[] = [
      { path: "fonts/a.ttf", digest: "sha256:1" },
      { path: "images/b.png", digest: "sha256:2" },
      { path: "fonts/a.ttf", digest: "sha256:3" },
    ];
    for (const [name, layout] of [["src/assets.ts", undefined], ["records/a & b.ts", "records/a & b.ts"]] as const) {
      const { root, loaded, result } = await read(
        { "package.json": JSON.stringify({ automovie: { layout: { assets: layout } } }), [name]: "" },
        () => ({ assets }),
      );
      assert.ok(result.status === "fulfilled");
      assert.deepEqual([...result.value], [["fonts/a.ttf", "sha256:3"], ["images/b.png", "sha256:2"]]);
      assert.deepEqual(loaded, [addressOf(root, name)]);
    }
  });

  test("a project without the module records no file and runs nothing", async (): Promise<void> => {
    const { loaded, result } = await read({ "package.json": "{}" }, () => assert.fail("No module is there"));
    assert.ok(result.status === "fulfilled");
    assert.equal(result.value.size, 0);
    assert.deepEqual(loaded, []);
  });

  test("an export that is no list and a module that fails are told, never read as no records", async (): Promise<void> => {
    const files = { "package.json": "{}", "src/assets.ts": "" };
    for (const exported of [{}, { assets: { "fonts/a.ttf": "sha256:1" } }, { default: [] }]) {
      const { result } = await read(files, () => exported);
      assert.ok(result.status === "rejected");
      assert.match(String(result.reason), /src\/assets\.ts must export the asset records as the list assets/u);
    }
    const failure: Error = new Error("The module does not run.");
    const { result } = await read(files, () => { throw failure; });
    assert.ok(result.status === "rejected");
    assert.equal(result.reason, failure);
  });
});
