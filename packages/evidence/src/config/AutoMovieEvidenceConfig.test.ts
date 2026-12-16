import assert from "node:assert/strict";
import { test, vi } from "vitest";
import type { IEvidenceClaim, IEvidenceConfig } from "@wrtnlabs/evidence";

import { ProductionWorkflowFixture } from "../internal/test/evidence/ProductionWorkflowFixture";

vi.mock("@wrtnlabs/evidence", (): never => {
  throw new Error("Configuration must work without loading the Evidence checker.");
});

test("assembles native claims at the public entry without loading a language parser", async (): Promise<void> => {
  const { AutoMovieEvidenceConfig } = await import("../index");
  ProductionWorkflowFixture.withRoot((location: string): void => {
    const claim: IEvidenceClaim = {
      type: "prisma",
      files: ["schema.prisma"],
      symbol: "relation",
      reference: { type: "markdown", files: ["requirements.md"], symbol: "h2" },
    };
    const config: IEvidenceConfig = AutoMovieEvidenceConfig.create({
      location,
      claims: [claim],
    });
    assert.deepEqual(config.claims.at(-1), claim);
    assert.notEqual(config.claims.at(-1), claim);
  });
});
