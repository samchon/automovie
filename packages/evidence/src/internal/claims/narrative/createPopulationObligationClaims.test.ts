import type { IEvidenceClaim } from "@wrtnlabs/evidence";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieEvidenceProductionStage } from "../../../narrative/AutoMovieEvidenceProductionStage";
import type { IStory } from "../../manuscript/IStory";
import { findLayer } from "../../manuscript/findLayer";
import { ProductionWorkflowFixture } from "../../test/evidence/ProductionWorkflowFixture";
import { createPopulationObligationClaims } from "./createPopulationObligationClaims";

test("asks each required, installed and language obligation once of the whole layer", (): void => {
  ProductionWorkflowFixture.withRoot((root: string): void => {
    const create = (stage: AutoMovieEvidenceProductionStage): IEvidenceClaim[] => {
      const story: IStory = ProductionWorkflowFixture.story(root, "short", {
        screenplay: stage,
      });
      return createPopulationObligationClaims(story, findLayer(story, "screenplay"));
    };
    const names = (): string[] =>
      create("evidence").map(({ name }): string => /each (\S+) item/u.exec(name!)![1]!);
    assert.deepEqual(names(), [
      "obligations/common.md",
      "obligations/narratives.md",
      "obligations/screenplay.md",
    ]);
    ProductionWorkflowFixture.write(root, "docs/contracts/story/obligations/realized.md", "# R\n");
    ProductionWorkflowFixture.write(root, "docs/contracts/language/obligations/screenplay.md", "# K\n");
    assert.deepEqual(names(), [
      "obligations/common.md",
      "obligations/narratives.md",
      "obligations/realized.md",
      "obligations/screenplay.md",
      "language/obligations/screenplay.md",
    ]);
    for (const claim of create("evidence")) {
      assert.equal(claim.disabled, false);
      assert.equal(claim.symbol, "file");
      assert.ok(!Array.isArray(claim.reference) && claim.reference.uniqueEvidence);
    }
    assert.ok(create("complete").every(({ disabled }) => disabled));
    assert.deepEqual(create("complete"), create("disabled"));
  });
});
