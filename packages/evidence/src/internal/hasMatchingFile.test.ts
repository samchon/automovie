import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { ProductionWorkflowFixture } from "./test/evidence/ProductionWorkflowFixture";
import { hasMatchingFile } from "./hasMatchingFile";

describe("hasMatchingFile", (): void => {
  test("matches regular files, respects exclusions, and ignores directories with matching names", (): void => {
    ProductionWorkflowFixture.withRoot((root: string): void => {
      ProductionWorkflowFixture.write(root, "docs/research/index.md", "# Index\n");
      ProductionWorkflowFixture.mkdir(root, "docs/research/folder.md");
      assert.equal(
        hasMatchingFile(root, "docs/research/**/*.md", ["docs/research/index.md"]),
        false,
      );
      ProductionWorkflowFixture.write(
        root,
        "docs/research/001-study.md",
        "# Study\n",
      );
      assert.equal(
        hasMatchingFile(root, "docs/research/**/*.md", ["docs/research/index.md"]),
        true,
      );
    });
  });
});
