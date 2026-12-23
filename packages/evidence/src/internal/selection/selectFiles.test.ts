import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "vitest";

import { ProductionWorkflowFixture } from "../test/evidence/ProductionWorkflowFixture";
import { selectFiles } from "./selectFiles";

test("lists files at any depth in the order of their numbers, whatever their width", (): void => {
  ProductionWorkflowFixture.withRoot((root: string): void => {
    for (const file of [
      "film/2-b/1000-late.md",
      "film/2-b/090-early.md",
      "film/010-c/scene.md",
      "film/2-b/index.md",
      "film/notes.txt",
    ])
      ProductionWorkflowFixture.write(root, file, "# File\n");
    assert.deepEqual(selectFiles(root, ["**/*.md", "!**/index.md"]), [
      "film/2-b/090-early.md",
      "film/2-b/1000-late.md",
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
