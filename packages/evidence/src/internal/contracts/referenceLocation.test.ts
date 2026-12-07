import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { referenceLocation } from "./referenceLocation";

describe("referenceLocation", (): void => {
  test("keeps H2 targets under docs/body and prefixes file targets under dot root", (): void => {
    assert.deepEqual(referenceLocation(["treatments/001-open.md"], "h2"), {
      root: "docs/body",
      files: ["treatments/001-open.md"],
    });
    assert.deepEqual(referenceLocation(["treatments/001-open.md"], "file"), {
      root: ".",
      files: ["docs/body/treatments/001-open.md"],
    });
  });
});
