import type { IEvidenceClaim } from "@wrtnlabs/evidence";

import { ProductionWorkflowFixture } from "../../../../../../test/src/support/evidence/ProductionWorkflowFixture";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { createSettingCoverageClaim } from "./createSettingCoverageClaim";

describe("createSettingCoverageClaim", (): void => {
  test("returns undefined when the canon directory is absent", (): void => {
    ProductionWorkflowFixture.withRoot((root: string): void => {
      const props = ProductionWorkflowFixture.props(root, "short");
      props.construction.screenplay = "evidence";
      assert.equal(
        createSettingCoverageClaim(props, "screenplay", "brief"),
        undefined,
      );
    });
  });

  test("enables only under evidence and disables identically under disabled and complete", (): void => {
    ProductionWorkflowFixture.withRoot((root: string): void => {
      ProductionWorkflowFixture.write(
        root,
        "docs/body/brief/sets/room.md",
        "# Room\n\n## Table {#table}\n",
      );
      const props = ProductionWorkflowFixture.props(root, "short");
      props.construction.screenplay = "evidence";
      const active: IEvidenceClaim | undefined = createSettingCoverageClaim(
        props,
        "screenplay",
        "brief",
      );
      assert.equal(active?.disabled, false);

      props.construction.screenplay = "complete";
      const completed: IEvidenceClaim | undefined = createSettingCoverageClaim(
        props,
        "screenplay",
        "brief",
      );
      props.construction.screenplay = "disabled";
      const disabled: IEvidenceClaim | undefined = createSettingCoverageClaim(
        props,
        "screenplay",
        "brief",
      );
      assert.deepEqual(completed, disabled);
      assert.equal(completed?.disabled, true);
    });
  });
});
