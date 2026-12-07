import type { IEvidenceClaim } from "@wrtnlabs/evidence";

import { ProductionWorkflowFixture } from "../../../../../../test/src/support/evidence/ProductionWorkflowFixture";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { createOutlineClaims } from "./createOutlineClaims";

describe("createOutlineClaims", (): void => {
  test("refuses unpaired outline contracts", (): void => {
    ProductionWorkflowFixture.withRoot((root: string): void => {
      ProductionWorkflowFixture.write(
        root,
        ".agents/skills/contracts/story/principles/index.md",
        "# Index\n\n## Part {#part}\n",
      );
      const props = ProductionWorkflowFixture.props(root, "long");
      assert.throws(
        () => createOutlineClaims(props),
        /Settings outline contracts must be installed as a pair/u,
      );
    });
  });

  test("follows construction.index falling back to settings and disables under disabled and complete", (): void => {
    ProductionWorkflowFixture.withRoot((root: string): void => {
      ProductionWorkflowFixture.write(
        root,
        ".agents/skills/contracts/story/principles/index.md",
        "# Index\n\n## Part {#part}\n",
      );
      ProductionWorkflowFixture.write(
        root,
        ".agents/skills/contracts/story/obligations/index.md",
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
      const props = ProductionWorkflowFixture.props(root, "long");
      props.construction.index = "evidence";
      props.construction.settings = "complete";
      const indexOnly: IEvidenceClaim[] = createOutlineClaims(props);
      assert.deepEqual(
        indexOnly.map((claim: IEvidenceClaim): boolean | undefined => claim.disabled),
        [false, false, true],
      );

      props.construction.index = "complete";
      props.construction.settings = "complete";
      const allComplete: IEvidenceClaim[] = createOutlineClaims(props);
      assert.deepEqual(
        allComplete.map((claim: IEvidenceClaim): boolean | undefined => claim.disabled),
        [true, true, true],
      );
    });
  });
});
