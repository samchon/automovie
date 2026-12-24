import type { IEvidenceClaim } from "@wrtnlabs/evidence";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IStory } from "../manuscript/IStory";
import { selectFiles } from "../selection/selectFiles";
import { ProductionWorkflowFixture } from "../test/evidence/ProductionWorkflowFixture";
import { collectStoryClaims } from "./collectStoryClaims";

/** A scene, and the file that answers for its units beside the manuscript. */
const SCENE: string = "docs/body/screenplay/film/001-open.md";
const ANSWER: string =
  "docs/evidence/construction/units/screenplay/film/001-open.md";

test("reads a route's answers beside the manuscript and leaves the production's own evidence files alone", (): void => {
  ProductionWorkflowFixture.withRoot((root: string): void => {
    ProductionWorkflowFixture.write(
      root,
      "docs/instructions/001-tone.md",
      "# Tone\n\n## Voice {#voice}\n",
    );
    for (const file of [SCENE, ANSWER])
      ProductionWorkflowFixture.write(root, file, "# Open\n\n## Start {#start}\n");
    const own: IEvidenceClaim = {
      name: "own",
      type: "markdown",
      root: "docs/body",
      files: ["screenplay/**/*.md"],
      symbol: "h2",
      evidenceFiles: ["docs/answers/*.md"],
      reference: { type: "markdown", files: ["docs/instructions/*.md"], symbol: "h2" },
    };
    const story: IStory = ProductionWorkflowFixture.story(root, "short", {
      brief: "complete",
      screenplay: "evidence",
    });
    const read = (detached: boolean, name: string): readonly string[] | undefined => {
      const claim: IEvidenceClaim | undefined = collectStoryClaims(
        { ...story, detached },
        [own],
      ).find((entry: IEvidenceClaim): boolean => entry.name === name);
      assert.ok(claim, name);
      return claim.type === "markdown" ? claim.evidenceFiles : undefined;
    };

    const instructed: string =
      "the screenplay canon realizes every user instruction";
    assert.deepEqual(selectFiles(root, read(true, instructed) ?? []), [ANSWER]);
    assert.equal(read(false, instructed), undefined);
    assert.deepEqual(read(true, "own"), own.evidenceFiles);
  });
});
