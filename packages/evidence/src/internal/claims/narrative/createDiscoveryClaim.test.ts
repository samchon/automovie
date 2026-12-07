import type { IEvidenceClaim } from "@wrtnlabs/evidence";

import { ProductionWorkflowFixture } from "../../../../../../test/src/support/evidence/ProductionWorkflowFixture";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { createDiscoveryClaim } from "./createDiscoveryClaim";

describe("createDiscoveryClaim", (): void => {
  test("stays active while current or any later layer is in evidence and disables when remaining layers are disabled or complete", (): void => {
    ProductionWorkflowFixture.withRoot((root: string): void => {
      const props = ProductionWorkflowFixture.props(root, "long");
      props.construction.settings = "complete";
      props.construction.treatments = "complete";
      props.construction.scripts = "evidence";
      props.construction.screenplay = "disabled";

      const settingsClaim: IEvidenceClaim = createDiscoveryClaim(
        props,
        "settings",
      );
      const scriptsClaim: IEvidenceClaim = createDiscoveryClaim(props, "scripts");
      const screenplayClaim: IEvidenceClaim = createDiscoveryClaim(
        props,
        "screenplay",
      );
      assert.equal(settingsClaim.disabled, false);
      assert.equal(scriptsClaim.disabled, false);
      assert.equal(screenplayClaim.disabled, true);
      assert.deepEqual(settingsClaim.evidenceExcludeCarriers, [
        "work/discovery/results.md",
      ]);

      props.construction.scripts = "complete";
      assert.equal(createDiscoveryClaim(props, "settings").disabled, true);
      assert.equal(createDiscoveryClaim(props, "scripts").disabled, true);
    });
  });
});
