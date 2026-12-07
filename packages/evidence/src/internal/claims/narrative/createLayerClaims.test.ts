import type { IEvidenceClaim } from "@wrtnlabs/evidence";

import { ProductionWorkflowFixture } from "../../../../../../test/src/support/evidence/ProductionWorkflowFixture";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { createLayerClaims } from "./createLayerClaims";

describe("createLayerClaims", (): void => {
  test("emits a single unit claim for canon layers and disables under disabled and complete", (): void => {
    ProductionWorkflowFixture.withRoot((root: string): void => {
      const props = ProductionWorkflowFixture.props(root, "long");
      props.construction.settings = "evidence";
      const active: IEvidenceClaim[] = createLayerClaims(props, "settings");
      assert.equal(active.length, 1);
      assert.equal(active[0]?.disabled, false);

      props.construction.settings = "complete";
      const completed: IEvidenceClaim[] = createLayerClaims(props, "settings");
      props.construction.settings = "disabled";
      const disabled: IEvidenceClaim[] = createLayerClaims(props, "settings");
      assert.deepEqual(completed, disabled);
      assert.equal(completed[0]?.disabled, true);
    });
  });

  test("emits file, unit, and canon coverage claims for short screenplay and long narrative layers", (): void => {
    ProductionWorkflowFixture.withRoot((root: string): void => {
      ProductionWorkflowFixture.write(
        root,
        "docs/body/brief/sets/room.md",
        "# Room\n\n## Table {#table}\n",
      );
      const shortProps = ProductionWorkflowFixture.props(root, "short");
      shortProps.construction.screenplay = "evidence";
      const shortClaims: IEvidenceClaim[] = createLayerClaims(
        shortProps,
        "screenplay",
      );
      assert.deepEqual(
        shortClaims.map((claim: IEvidenceClaim) => [
          claim.symbol,
          claim.disabled,
          claim.name,
        ]),
        [
          ["file", false, "screenplay unit files account for the layers they inherit"],
          [
            "h2",
            false,
            "screenplay H2 units answer their principle checklists, and account for the layers they inherit",
          ],
          ["h2", false, "screenplay H2 consumers cite their brief dependencies"],
        ],
      );
      shortProps.construction.screenplay = "complete";
      assert.equal(
        createLayerClaims(shortProps, "screenplay").every(
          (claim: IEvidenceClaim): boolean => claim.disabled === true,
        ),
        true,
      );
    });
  });
});
