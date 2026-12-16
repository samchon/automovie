import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IEvidenceClaim } from "@wrtnlabs/evidence";

import { ProductionWorkflowFixture } from "../../test/evidence/ProductionWorkflowFixture";
import { createReviewClaims } from "./createReviewClaims";

describe("createReviewClaims", (): void => {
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
      const props = ProductionWorkflowFixture.props(root, "short");
      props.construction.screenplay = "disabled";
      assert.deepEqual(createReviewClaims(props, "screenplay"), []);
      props.construction.screenplay = "complete";
      assert.deepEqual(createReviewClaims(props, "screenplay"), []);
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
      const props = ProductionWorkflowFixture.props(root, "short");
      props.construction.screenplay = "evidence";

      const legacy: IEvidenceClaim[] = createReviewClaims(props, "screenplay");
      assert.equal(legacy.length, 2);
      assert.equal(legacy[0]?.root, "docs/review/draft/screenplay/round-2");

      ProductionWorkflowFixture.write(
        root,
        "docs/review/draft/screenplay/film/001-open.md",
        "# Current\n",
      );
      const current: IEvidenceClaim[] = createReviewClaims(props, "screenplay");
      assert.equal(current[0]?.root, "docs/review/draft/screenplay");
      assert.equal(current[0]?.files.includes("!round-1/**"), true);
      assert.equal(current[0]?.files.includes("!round-2/**"), true);
    });
  });

  test("checks the pilot prefix, Unicode scene number, extension and exact review depth", (): void => {
    ProductionWorkflowFixture.withRoot((root: string): void => {
      seedReviewContracts(root);
      const folder: string = "docs/review/draft/screenplay";
      const props = ProductionWorkflowFixture.props(root);
      props.narrativeScope = { mode: "first-part-pilot", part: "001-pilot" };
      props.construction.screenplay = "evidence";
      for (const file of [
        "round-9/001-pilot/episode/001-open.md",
        "001-other/episode/001-open.md",
        "001-pilot/001-open.md",
        "001-pilot/episode/01-open.md",
        "001-pilot/episode/001-openXmd",
        "001-pilot/episode/deeper/001-open.md",
      ])
        ProductionWorkflowFixture.write(root, `${folder}/${file}`, "# Review\n");
      assert.equal(createReviewClaims(props, "screenplay")[0]?.root, `${folder}/round-9`);
      ProductionWorkflowFixture.write(
        root,
        `${folder}/001-pilot/.episode/가😀1-.md`,
        "# Current\n",
      );
      assert.equal(createReviewClaims(props, "screenplay")[0]?.root, folder);
    });
  });

  test("keeps settings, brief, treatment and verdict selection distinct", (): void => {
    ProductionWorkflowFixture.withRoot((root: string): void => {
      seedReviewContracts(root);
      const props = ProductionWorkflowFixture.props(root);
      for (const [layer, excluded, selected] of [
        ["settings", "outline/index.md", "123-place/.md"],
        ["brief", "123-place/item.md", "cast/actor.md"],
        ["treatments", "episode/001-item.md", "001-item.md"],
        ["scripts", "verdict/other.md", "verdict/index.md"],
      ] as const) {
        props.construction[layer] = "evidence";
        const folder: string = `docs/review/draft/${layer}`;
        ProductionWorkflowFixture.write(root, `${folder}/${excluded}`, "# Excluded\n");
        assert.deepEqual(createReviewClaims(props, layer), []);
        ProductionWorkflowFixture.write(root, `${folder}/${selected}`, "# Selected\n");
        assert.equal(createReviewClaims(props, layer)[0]?.root, folder);
      }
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
      const props = ProductionWorkflowFixture.props(root, "short");
      props.construction.screenplay = "evidence";
      assert.throws(
        () => createReviewClaims(props, "screenplay"),
        /Review round must be a directory/u,
      );
    });
  });
});
