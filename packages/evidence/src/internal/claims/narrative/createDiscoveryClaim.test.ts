import type { IEvidenceClaim } from "@wrtnlabs/evidence";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieEvidenceProductionStage } from "../../../narrative/AutoMovieEvidenceProductionStage";
import type { IStory } from "../../manuscript/IStory";
import { findLayer } from "../../manuscript/findLayer";
import { ProductionWorkflowFixture } from "../../test/evidence/ProductionWorkflowFixture";
import { createDiscoveryClaim } from "./createDiscoveryClaim";

test("stays active while its layer or a later one is in evidence", (): void => {
  ProductionWorkflowFixture.withRoot((root: string): void => {
    const create = (scripts: AutoMovieEvidenceProductionStage, name: string): IEvidenceClaim => {
      const story: IStory = ProductionWorkflowFixture.story(root, "long", {
        settings: "complete",
        treatments: "complete",
        scripts,
      });
      return createDiscoveryClaim(story, findLayer(story, name));
    };
    assert.equal(create("evidence", "settings").disabled, false);
    assert.equal(create("evidence", "scripts").disabled, false);
    assert.equal(create("evidence", "screenplay").disabled, true);
    assert.equal(create("complete", "settings").disabled, true);
    assert.deepEqual(create("evidence", "settings").evidenceExcludeCarriers, [
      "work/discovery/results.md",
    ]);
  });
});
