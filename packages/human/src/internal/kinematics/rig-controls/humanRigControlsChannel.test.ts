import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanRigControlsChannel } from "./humanRigControlsChannel";

describe("humanRigControlsChannel", () => {
  test("returns a registered angular path unchanged", () => {
    assert.equal(humanRigControlsChannel("legs.right.knee.rotation"), "legs.right.knee.rotation");
  });

  test("refuses a jaw travel path, which reads millimetres", () => {
    assert.throws(() => humanRigControlsChannel("head.jaw.opening"), /Unknown Human degree channel/);
  });
});
