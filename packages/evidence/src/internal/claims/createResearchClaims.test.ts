import assert from "node:assert/strict";
import { test } from "node:test";

import { createResearchClaims } from "./createResearchClaims";

test("omits the index and selects detached study evidence against shared principles", (): void => {
  assert.deepEqual(createResearchClaims(), [{
    name: "research studies",
    type: "markdown",
    files: ["docs/research/**/*.md", "!docs/research/index.md"],
    evidenceFiles: ["docs/evidence/construction/files/research/**/*.md"],
    symbol: "file",
    reference: {
      type: "markdown",
      root: ".agents/skills/contracts/story",
      files: ["principles/research.md"],
      symbol: "h2",
      checklist: true,
    },
  }]);
  assert.deepEqual(createResearchClaims({ skills: "../shared" })[0]?.reference, {
    type: "markdown",
    root: "../shared/contracts/story",
    files: ["principles/research.md"],
    symbol: "h2",
    checklist: true,
  });
});
