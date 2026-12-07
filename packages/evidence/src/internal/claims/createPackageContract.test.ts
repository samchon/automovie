import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IEvidenceClaim } from "@wrtnlabs/evidence";

import { createPackageContract } from "./createPackageContract";

describe("createPackageContract", (): void => {
  test("creates one checklist claim per owning layer and disables disabled and complete layers", (): void => {
    const claims: IEvidenceClaim[] = createPackageContract({
      document: "work/principles/voice.md",
      layers: {
        settings: "disabled",
        treatments: "complete",
        screenplay: "evidence",
      },
      narrativeScope: { mode: "complete-work" },
      reason: "keep dialogue concise",
      symbol: "h2",
    });
    assert.deepEqual(
      claims.map((entry: IEvidenceClaim) => [entry.name, entry.disabled]),
      [
        ["settings units keep dialogue concise", true],
        ["treatments units keep dialogue concise", true],
        ["screenplay units keep dialogue concise", false],
      ],
    );
  });

  test("refuses an empty owning layer map", (): void => {
    assert.throws(
      () =>
        createPackageContract({
          document: "work/principles/voice.md",
          layers: {},
          narrativeScope: { mode: "complete-work" },
          reason: "keep dialogue concise",
          symbol: "h2",
        }),
      /at least one owning layer/u,
    );
  });
});
