import { ProductionWorkflowFixture } from "../../../../test/src/support/evidence/ProductionWorkflowFixture";
import { assert, describe, test } from "../../../../test/src/support/unit";
import { assertProductionContractLayout } from "./assertProductionContractLayout";

describe("assertProductionContractLayout", (): void => {
  test("accepts production contracts under docs/contracts/{work,language}", (): void => {
    ProductionWorkflowFixture.withRoot((root: string): void => {
      ProductionWorkflowFixture.write(
        root,
        "docs/contracts/work/principles/tone.md",
        "# Tone\n",
      );
      ProductionWorkflowFixture.write(
        root,
        "docs/contracts/language/principles/korean.md",
        "# Korean\n",
      );
      assert.doesNotThrow(() => assertProductionContractLayout(root));
    });
  });

  test("refuses retired work and language folders under .agents/skills/contracts/story", (): void => {
    ProductionWorkflowFixture.withRoot((root: string): void => {
      ProductionWorkflowFixture.mkdir(
        root,
        ".agents/skills/contracts/story/work",
      );
      ProductionWorkflowFixture.mkdir(
        root,
        ".agents/skills/contracts/story/language",
      );
      assert.throws(
        () => assertProductionContractLayout(root),
        /\.agents\/skills\/contracts\/story\/work -> docs\/contracts\/work, \.agents\/skills\/contracts\/story\/language -> docs\/contracts\/language/u,
      );
    });
  });
});
