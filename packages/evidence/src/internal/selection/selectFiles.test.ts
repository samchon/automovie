import assert from "node:assert/strict";
import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import path from "node:path";
import { test, vi } from "vitest";

import { ProductionWorkflowFixture } from "../test/evidence/ProductionWorkflowFixture";
import { selectFiles } from "./selectFiles";

test("parses a leading number at most once per ordered entry", () => {
  for (const size of [8, 16]) {
    ProductionWorkflowFixture.withRoot((root) => {
      const names = Array.from({ length: size }, (_, i) => `${i + 1}-take.md`);
      for (const name of names) ProductionWorkflowFixture.write(root, name, "# Take\n");
      const parse = vi.spyOn(globalThis, "BigInt");
      try {
        const files = selectFiles(root, ["*.md"]);
        const calls = parse.mock.calls.length;
        assert.deepEqual(files, names);
        assert.ok(calls <= size, `${calls} numeric conversions for ${size} paths`);
      } finally {
        parse.mockRestore();
      }
    });
  }
});

test("lists files at any depth in the order of their numbers, whatever their width", (): void => {
  ProductionWorkflowFixture.withRoot((root: string): void => {
    for (const file of [
      "film/2-b/1000-late.md",
      "film/2-b/090-early.md",
      "film/2-b/09007199254740993-last.md",
      "film/2-b/9007199254740992-first.md",
      "film/2-b/100-z.md",
      "film/2-b/0100-a.md",
      "film/2-b/credits.md",
      "film/010-c/scene.md",
      "film/2-b/index.md",
      "film/notes.txt",
    ])
      ProductionWorkflowFixture.write(root, file, "# File\n");
    assert.deepEqual(selectFiles(root, ["**/*.md", "!**/index.md"]), [
      "film/2-b/090-early.md",
      "film/2-b/0100-a.md",
      "film/2-b/100-z.md",
      "film/2-b/1000-late.md",
      "film/2-b/9007199254740992-first.md",
      "film/2-b/09007199254740993-last.md",
      "film/2-b/credits.md",
      "film/010-c/scene.md",
    ]);
    assert.deepEqual(selectFiles(path.join(root, "absent"), ["**"]), []);
  });
});

test("follows a linked folder and stops at one that leads back", (): void => {
  ProductionWorkflowFixture.withRoot((root: string): void => {
    ProductionWorkflowFixture.write(root, "shared/a.md", "# A\n");
    ProductionWorkflowFixture.write(root, "story/b.md", "# B\n");
    fs.symlinkSync(path.join(root, "shared"), path.join(root, "story/linked"), "junction");
    fs.symlinkSync(path.join(root, "story"), path.join(root, "story/loop"), "junction");
    assert.deepEqual(selectFiles(path.join(root, "story"), ["**/*.md"]), [
      "b.md",
      "linked/a.md",
    ]);
  });
});

test("resolves a folder's real path once across multiple linked subdirectories", (): void => {
  ProductionWorkflowFixture.withRoot((root: string): void => {
    ProductionWorkflowFixture.write(root, "shared-a/one.md", "# One\n");
    ProductionWorkflowFixture.write(root, "shared-b/two.md", "# Two\n");
    ProductionWorkflowFixture.write(root, "story/base.md", "# Base\n");
    const storyDir: string = path.join(root, "story");
    fs.symlinkSync(path.join(root, "shared-a"), path.join(storyDir, "link-a"), "junction");
    fs.symlinkSync(path.join(root, "shared-b"), path.join(storyDir, "link-b"), "junction");
    fs.symlinkSync(storyDir, path.join(storyDir, "loop-a"), "junction");
    fs.symlinkSync(storyDir, path.join(storyDir, "loop-b"), "junction");
    const realStory: string = fs.realpathSync(storyDir);
    const spy = vi.spyOn(fs, "realpathSync");
    syncBuiltinESMExports();
    try {
      assert.deepEqual(selectFiles(storyDir, ["**/*.md"]), [
        "base.md",
        "link-a/one.md",
        "link-b/two.md",
      ]);
      const callsOnStory: number = spy.mock.calls.filter(
        ([target]): boolean => String(target) === storyDir || String(target) === realStory,
      ).length;
      assert.equal(callsOnStory, 1);
    } finally {
      spy.mockRestore();
      syncBuiltinESMExports();
    }
  });
});
