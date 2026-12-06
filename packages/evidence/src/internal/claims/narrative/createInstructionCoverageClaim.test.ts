import type { IEvidenceClaim } from "@wrtnlabs/evidence";

import { ProductionWorkflowFixture } from "../../../../../../test/src/support/evidence/ProductionWorkflowFixture";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { createInstructionCoverageClaim } from "./createInstructionCoverageClaim";

describe("createInstructionCoverageClaim", (): void => {
  test("returns undefined when docs/instructions is absent", (): void => {
    ProductionWorkflowFixture.withRoot((root: string): void => {
      const props = ProductionWorkflowFixture.props(root, "long");
      props.construction.settings = "evidence";
      assert.equal(createInstructionCoverageClaim(props, "settings"), undefined);
    });
  });

  test("enables only under evidence, disables under disabled and complete, and allows exclusion only on treatments", (): void => {
    ProductionWorkflowFixture.withRoot((root: string): void => {
      ProductionWorkflowFixture.write(
        root,
        "docs/instructions/001-tone.md",
        "# Tone\n\n## Voice {#voice}\n",
      );
      const props = ProductionWorkflowFixture.props(root, "long");
      props.construction.settings = "evidence";
      props.construction.treatments = "complete";
      props.construction.screenplay = "disabled";

      const settings: IEvidenceClaim | undefined =
        createInstructionCoverageClaim(props, "settings");
      const treatments: IEvidenceClaim | undefined =
        createInstructionCoverageClaim(props, "treatments");
      const screenplay: IEvidenceClaim | undefined =
        createInstructionCoverageClaim(props, "screenplay");

      assert.equal(settings?.disabled, false);
      assert.equal(treatments?.disabled, true);
      assert.equal(screenplay?.disabled, true);
      assert.deepEqual(settings?.reference, {
        type: "markdown",
        root: "docs",
        files: ["instructions/*.md"],
        symbol: "h2",
        noEvidenceExclude: true,
      });
      assert.deepEqual(treatments?.reference, {
        type: "markdown",
        root: "docs",
        files: ["instructions/*.md"],
        symbol: "h2",
        noEvidenceExclude: false,
      });
    });
  });
});
