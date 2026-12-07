import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { createEvidenceFiles } from "./createEvidenceFiles";

describe("createEvidenceFiles", (): void => {
  test("mirrors file and h2 selectors under detached construction roots while preserving exclusions", (): void => {
    assert.deepEqual(
      createEvidenceFiles("h2", ["screenplay/*/???-*.md", "!screenplay/draft/**"]),
      [
        "docs/evidence/construction/units/screenplay/*/???-*.md",
        "!docs/evidence/construction/units/screenplay/draft/**",
      ],
    );
    assert.deepEqual(
      createEvidenceFiles("file", ["settings/sets/*.md", "!settings/outline/**"]),
      [
        "docs/evidence/construction/files/settings/sets/*.md",
        "!docs/evidence/construction/files/settings/outline/**",
      ],
    );
  });
});
