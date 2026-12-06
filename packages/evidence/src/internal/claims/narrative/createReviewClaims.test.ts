import type { IEvidenceClaim } from "@wrtnlabs/evidence";

import { ProductionWorkflowFixture } from "../../../../../../test/src/support/evidence/ProductionWorkflowFixture";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { createReviewClaims } from "./createReviewClaims";

describe("createReviewClaims", (): void => {
  function seedReviewContracts(root: string): void {
    ProductionWorkflowFixture.write(
      root,
      ".agents/skills/contracts/story/principles/review.md",
      "# Review\n\n## Scope {#scope}\n",
    );
    ProductionWorkflowFixture.write(
      root,
      ".agents/skills/contracts/story/obligations/review.md",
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
