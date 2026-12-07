import assert from "node:assert/strict";
import { test } from "node:test";

import { createEvidenceConfig } from "./createEvidenceConfig";

void test("selects requested source extensions and leaves tests outside type-only claims", () => {
  const typeOnly = createEvidenceConfig({
    scope: "types",
    extensions: ["tsx", "mts"],
  });
  assert.deepEqual(
    typeOnly.claims.map((claim) => ({
      name: claim.name,
      files: "files" in claim ? claim.files : undefined,
    })),
    ["documentation", "types"].map((name) => ({
      name,
      files: [
        "src/*.tsx",
        "src/*/*.tsx",
        "!src/**/*.test.tsx",
        "src/*.mts",
        "src/*/*.mts",
        "!src/**/*.test.mts",
      ],
    })),
  );
  assert.deepEqual(
    createEvidenceConfig().claims.map(({ name }) => name),
    ["documentation", "types", "functions"],
  );
});
