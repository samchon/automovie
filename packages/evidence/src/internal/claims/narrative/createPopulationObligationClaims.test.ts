import type { IEvidenceClaim } from "@wrtnlabs/evidence";

import { ProductionWorkflowFixture } from "../../../../../../test/src/support/evidence/ProductionWorkflowFixture";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { createPopulationObligationClaims } from "./createPopulationObligationClaims";

describe("createPopulationObligationClaims", (): void => {
  test("includes shared and language obligations with uniqueEvidence and disables under disabled and complete", (): void => {
    ProductionWorkflowFixture.withRoot((root: string): void => {
      ProductionWorkflowFixture.write(
        root,
        "docs/contracts/language/obligations/screenplay.md",
        "# Korean screenplay\n\n## Register {#register}\n",
      );
      const props = ProductionWorkflowFixture.props(root, "short");
      props.construction.screenplay = "evidence";
      const active: IEvidenceClaim[] = createPopulationObligationClaims(
        props,
        "screenplay",
      );
      assert.equal(active.length >= 2, true);
      assert.equal(
        active.every((claim: IEvidenceClaim): boolean => claim.disabled === false),
        true,
      );
      assert.equal(
        active.some(
          (claim: IEvidenceClaim): boolean =>
            claim.name?.includes("language/obligations/screenplay.md") === true,
        ),
        true,
      );

      props.construction.screenplay = "complete";
      const completed: IEvidenceClaim[] = createPopulationObligationClaims(
        props,
        "screenplay",
      );
      props.construction.screenplay = "disabled";
      const disabled: IEvidenceClaim[] = createPopulationObligationClaims(
        props,
        "screenplay",
      );
      assert.deepEqual(completed, disabled);
      assert.equal(
        completed.every((claim: IEvidenceClaim): boolean => claim.disabled === true),
        true,
      );
    });
  });
});
