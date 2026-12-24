import type { IEvidenceClaim } from "@wrtnlabs/evidence";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IStory } from "../../manuscript/IStory";
import { findLayer } from "../../manuscript/findLayer";
import { ProductionWorkflowFixture } from "../../test/evidence/ProductionWorkflowFixture";
import { createInstructionCoverageClaim } from "./createInstructionCoverageClaim";

test("covers the instructions in each layer that declares it, once the folder exists", (): void => {
  ProductionWorkflowFixture.withRoot((root: string): void => {
    const story: IStory = ProductionWorkflowFixture.story(root, "long", {
      settings: "evidence",
      treatments: "complete",
    });
    const create = (name: string): IEvidenceClaim | undefined =>
      createInstructionCoverageClaim(story, findLayer(story, name));
    assert.equal(create("settings"), undefined);
    ProductionWorkflowFixture.write(root, "docs/instructions/001-tone.md", "# Tone\n");
    for (const [name, disabled, every] of [
      ["settings", false, true],
      ["treatments", true, false],
    ] as const) {
      assert.equal(create(name)?.disabled, disabled);
      assert.deepEqual(create(name)?.reference, {
        type: "markdown",
        root: "docs",
        files: ["instructions/*.md"],
        symbol: "h2",
        noEvidenceExclude: every,
      });
    }
    assert.equal(create("screenplay"), undefined);
  });
});
