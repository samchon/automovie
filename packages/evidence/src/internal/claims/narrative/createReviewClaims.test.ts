import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IEvidenceClaim,
  IEvidenceMarkdownReference,
} from "@wrtnlabs/evidence";

import type { IStory } from "../../manuscript/IStory";
import { createLayerStory } from "../../manuscript/createLayerStory";
import { findLayer } from "../../manuscript/findLayer";
import { ProductionWorkflowFixture } from "../../test/evidence/ProductionWorkflowFixture";
import { createReviewClaims } from "./createReviewClaims";

describe("createReviewClaims", (): void => {
  function create(story: IStory, layer: string): IEvidenceClaim[] {
    return createReviewClaims(story, findLayer(story, layer));
  }

  function seedReviewContracts(root: string): void {
    ProductionWorkflowFixture.write(
      root,
      "docs/contracts/story/principles/review.md",
      "# Review\n\n## Scope {#scope}\n",
    );
    ProductionWorkflowFixture.write(
      root,
      "docs/contracts/story/obligations/review.md",
      "# Verdict\n\n## Decision {#decision}\n",
    );
  }

  test("returns no claims when stage is disabled or complete", (): void => {
    ProductionWorkflowFixture.withRoot((root: string): void => {
      seedReviewContracts(root);
      ProductionWorkflowFixture.write(
        root,
        "docs/review/draft/screenplay/film/001-open.md",
        "# Review\n",
      );
      for (const stage of ["disabled", "complete"] as const)
        assert.deepEqual(
          create(ProductionWorkflowFixture.story(root, "short", { screenplay: stage }), "screenplay"),
          [],
        );
    });
  });

  test("prefers current review files excluding round subtrees and falls back to the highest numeric legacy round", (): void => {
    ProductionWorkflowFixture.withRoot((root: string): void => {
      seedReviewContracts(root);
      ProductionWorkflowFixture.write(
        root,
        "docs/review/draft/screenplay/round-1/film/001-open.md",
        "# Round 1\n",
      );
      ProductionWorkflowFixture.write(
        root,
        "docs/review/draft/screenplay/round-2/film/001-open.md",
        "# Round 2\n",
      );
      const story: IStory = ProductionWorkflowFixture.story(root, "short", {
        screenplay: "evidence",
      });

      const legacy: IEvidenceClaim[] = create(story, "screenplay");
      assert.equal(legacy.length, 2);
      assert.equal(legacy[0]?.root, "docs/review/draft/screenplay/round-2");

      ProductionWorkflowFixture.write(
        root,
        "docs/review/draft/screenplay/film/001-open.md",
        "# Current\n",
      );
      const current: IEvidenceClaim[] = create(story, "screenplay");
      assert.equal(current[0]?.root, "docs/review/draft/screenplay");
      assert.equal(current[0]?.files.includes("!round-1/**"), true);
      assert.equal(current[0]?.files.includes("!round-2/**"), true);
    });
  });

  test("starts a current review only from a file of the pilot, at any depth and with any name", (): void => {
    ProductionWorkflowFixture.withRoot((root: string): void => {
      seedReviewContracts(root);
      const folder: string = "docs/review/draft/screenplay";
      const story: IStory = ProductionWorkflowFixture.story(
        root,
        "long",
        { screenplay: "evidence" },
        { mode: "first-part-pilot", part: "001-pilot" },
      );
      for (const file of [
        "round-9/001-pilot/episode/001-open.md",
        "001-other/episode/001-open.md",
        "001-pilot/index.md",
        "001-pilot/episode/001-openXmd",
      ])
        ProductionWorkflowFixture.write(root, `${folder}/${file}`, "# Review\n");
      assert.equal(create(story, "screenplay")[0]?.root, `${folder}/round-9`);
      ProductionWorkflowFixture.write(
        root,
        `${folder}/film/001-pilot/.episode/가😀1-.md`,
        "# Current\n",
      );
      assert.equal(create(story, "screenplay")[0]?.root, folder);
    });
  });

  test("starts from an authored counterpart or a verdict, never from an outline, and keeps the verdict out of the units", (): void => {
    for (const [mode, layer, excluded, selected] of [
      ["long", "settings", "outline/index.md", "vehicles/crane.md"],
      ["short", "brief", "outline/index.md", "animals/horse.md"],
      ["long", "treatments", "index.md", "episode/001-item.md"],
      ["long", "scripts", "verdict/index.txt", "verdict/index.md"],
    ] as const)
      ProductionWorkflowFixture.withRoot((root: string): void => {
        seedReviewContracts(root);
        const story: IStory = ProductionWorkflowFixture.story(root, mode, {
          [layer]: "evidence",
        });
        const folder: string = `docs/review/draft/${layer}`;
        ProductionWorkflowFixture.write(root, `${folder}/${excluded}`, "# Excluded\n");
        assert.deepEqual(create(story, layer), []);
        ProductionWorkflowFixture.write(root, `${folder}/${selected}`, "# Selected\n");
        const claims: IEvidenceClaim[] = create(story, layer);
        assert.equal(claims[0]?.root, folder);
        assert.equal(claims[0]?.files.at(-1), "!verdict/index.md");
        assert.deepEqual(claims[1]?.files, ["verdict/index.md"]);
      });
  });

  test("refuses a non-directory numeric round entry during legacy selection", (): void => {
    ProductionWorkflowFixture.withRoot((root: string): void => {
      seedReviewContracts(root);
      ProductionWorkflowFixture.write(
        root,
        "docs/review/draft/screenplay/round-3",
        "not a directory\n",
      );
      const story: IStory = ProductionWorkflowFixture.story(root, "short", {
        screenplay: "evidence",
      });
      assert.throws(
        () => create(story, "screenplay"),
        /Review round must be a directory/u,
      );
    });
  });

  test("emits a dot lineage root for a layer rooted at the production folder", (): void => {
    ProductionWorkflowFixture.withRoot((root: string): void => {
      seedReviewContracts(root);
      ProductionWorkflowFixture.write(
        root,
        "docs/review/draft/codex/001-open.md",
        "# Review\n",
      );
      const story: IStory = createLayerStory({ location: root }, [
        { name: "codex", root: "." },
      ]);
      const claims: IEvidenceClaim[] = create(story, "codex");
      assert.equal(claims.length, 2);
      const references: readonly IEvidenceMarkdownReference[] = claims[0]!
        .reference as readonly IEvidenceMarkdownReference[];
      assert.equal(references[0]?.root, ".");
    });
  });
});
