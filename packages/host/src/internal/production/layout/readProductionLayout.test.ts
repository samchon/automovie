import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import type { IProductionLayout } from "./IProductionLayout";
import { readProductionLayout } from "./readProductionLayout";

describe("readProductionLayout", () => {
  /** A production with the given layout, and a folder of someone else beside it. */
  function withLayout(layout: unknown, run: (root: string) => void): void {
    const base: string = fs.mkdtempSync(
      path.join(os.tmpdir(), "automovie-layout-"),
    );
    try {
      const root: string = path.join(base, "film");
      fs.mkdirSync(root);
      fs.mkdirSync(path.join(base, "outside"));
      fs.symlinkSync(
        path.join(base, "outside"),
        path.join(root, "link"),
        "junction",
      );
      fs.writeFileSync(
        path.join(root, "package.json"),
        JSON.stringify({ automovie: { layout } }),
      );
      run(root);
    } finally {
      fs.rmSync(base, { recursive: true });
    }
  }

  const places = (root: string): string[] => {
    const layout: IProductionLayout = readProductionLayout(root);
    return [
      layout.film("rain", "videos"),
      layout.stills("rain"),
      layout.reviews,
      layout.candidate("rain"),
      layout.cache("compiler"),
      layout.frames,
      layout.receipts,
    ].map((file: string): string =>
      path.relative(root, file).split(path.sep).join("/"),
    );
  };

  test("keeps today's folders without a layout, and needs no node_modules folder", () => {
    withLayout(undefined, (root: string): void => {
      const common: string[] = [
        "media/automovie/rain/videos",
        "media/capture/rain",
        "media/automovie/review",
        "docs/acceptance/rain.candidate.json",
      ];
      const kept: string[] = [".cache/render", ".cache/automovie/check"];
      assert.deepEqual(places(root), [
        ...common, ".cache/automovie/compiler", ...kept,
      ]);
      fs.mkdirSync(path.join(root, "node_modules"));
      assert.deepEqual(places(root), [
        ...common, "node_modules/.cache/automovie/compiler", ...kept,
      ]);
      const { subjects, checks, assets } = readProductionLayout(root);
      assert.deepEqual(
        [subjects, checks, assets],
        ["src/subjects.ts", "src/executable/check.ts", "src/assets.ts"],
      );
    });
  });

  test("places everything below the folders the production names", () => {
    withLayout(
      { media: "dist/films", cache: "tmp/store", records: "review", subjects: "a.ts", checks: "b.ts", assets: "c.ts" },
      (root: string): void => {
        assert.deepEqual(places(root), [
          "dist/films/automovie/rain/videos",
          "dist/films/capture/rain",
          "dist/films/automovie/review",
          "review/rain.candidate.json",
          "tmp/store/compiler",
          "tmp/store/render",
          "tmp/store/check",
        ]);
        const { subjects, checks, assets } = readProductionLayout(root);
        assert.deepEqual([subjects, checks, assets], ["a.ts", "b.ts", "c.ts"]);
      },
    );
  });

  test("refuses a path outside the production, a cache around media and an unknown field", () => {
    for (const [layout, reason] of [
      [{ media: "../outside" }, /automovie\.layout\.media .*not "\.\.\/outside"/u],
      [{ media: "link/films" }, /automovie\.layout\.media .*not "link\/films"/u],
      [{ assets: "link/assets.ts" }, /automovie\.layout\.assets .*not "link\/assets\.ts"/u],
      [{ cache: "." },/automovie\.layout\.cache .*not "\."/u],
      [{ records: 7 }, /automovie\.layout\.records must be a path/u],
      [{ cache: "out", media: "out/films" }, /layout\.media must lie outside/u],
      [{ films: "out" }, /layout\.films is unknown/u],
      ["out", /layout must be an object/u],
    ] as const)
      withLayout(layout, (root: string): void => {
        assert.throws(() => readProductionLayout(root), reason);
      });
  });

  test("refuses a subject name that is no folder on every system", () => {
    withLayout(undefined, (root: string): void => {
      const layout: IProductionLayout = readProductionLayout(root);
      assert.equal(
        layout.stills("episode/one"),
        path.join(root, "media", "capture", "episode", "one"),
      );
      for (const name of ["", "..", "a:b", "nul", "Com1.txt", "end.", "a//b"])
        assert.throws(() => layout.film(name, "videos"), /cannot name a folder/u);
    });
  });
});
