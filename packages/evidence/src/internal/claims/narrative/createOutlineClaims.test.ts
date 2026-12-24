import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IEvidenceClaim } from "@wrtnlabs/evidence";

import type { AutoMovieEvidenceProductionStage } from "../../../narrative/AutoMovieEvidenceProductionStage";
import type { IStory } from "../../manuscript/IStory";
import { findLayer } from "../../manuscript/findLayer";
import { ProductionWorkflowFixture } from "../../test/evidence/ProductionWorkflowFixture";
import { createOutlineClaims } from "./createOutlineClaims";

describe("createOutlineClaims", (): void => {
  test("refuses unpaired outline contracts", (): void => {
    ProductionWorkflowFixture.withRoot((root: string): void => {
      ProductionWorkflowFixture.write(
        root,
        "docs/contracts/story/principles/index.md",
        "# Index\n\n## Part {#part}\n",
      );
      const story: IStory = ProductionWorkflowFixture.story(root, "long");
      assert.throws(
        () => createOutlineClaims(story, findLayer(story, "settings")),
        /settings outline contracts must be installed as a pair/u,
      );
    });
  });

  test("follows construction.index falling back to settings and disables under disabled and complete", (): void => {
    ProductionWorkflowFixture.withRoot((root: string): void => {
      ProductionWorkflowFixture.write(
        root,
        "docs/contracts/story/principles/index.md",
        "# Index\n\n## Part {#part}\n",
      );
      ProductionWorkflowFixture.write(
        root,
        "docs/contracts/story/obligations/index.md",
        "# Order\n\n## Sequence {#sequence}\n",
      );
      ProductionWorkflowFixture.write(
        root,
        "docs/body/settings/sets/room.md",
        "# Room\n\n## Table {#table}\n",
      );
      ProductionWorkflowFixture.write(
        root,
        "docs/body/settings/outline/index.md",
        "# Outline\n\n## Part 1 {#p1}\n\n### Room {#sets--room}\n",
      );
      const create = (
        index: AutoMovieEvidenceProductionStage | undefined,
        settings: AutoMovieEvidenceProductionStage,
      ): IEvidenceClaim[] => {
        const story: IStory = ProductionWorkflowFixture.story(root, "long", {
          index,
          settings,
        });
        return createOutlineClaims(story, findLayer(story, "settings"));
      };
      const indexOnly: IEvidenceClaim[] = create("evidence", "complete");
      assert.deepEqual(
        indexOnly.map((claim: IEvidenceClaim): boolean | undefined => claim.disabled),
        [false, false, true],
      );

      for (const [index, settings, disabled] of [
        ["complete", "complete", [true, true, true]],
        [undefined, "evidence", [false, false, false]],
      ] as const)
        assert.deepEqual(
          create(index, settings).map((claim) => claim.disabled),
          disabled,
        );
    });
  });
});
