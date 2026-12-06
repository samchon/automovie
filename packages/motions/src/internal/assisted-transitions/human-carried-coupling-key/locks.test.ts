import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { locks } from "./locks";

describe("locks", () => {
  test("locks only a grip that names the region it holds", () => {
    assert.equal(locks({ type: "bearer", role: "bearer", region: "palmLeft", at: "forearmRight" }), true);
    assert.equal(locks({ type: "own", region: "palmRight", at: "wristLeft" }), true);
  });

  test("leaves nothing taken, a bare region and an unplaced grip unlocked", () => {
    assert.equal(locks(null), false);
    assert.equal(locks("palmLeft"), false);
    assert.equal(locks({ type: "bearer", role: "second", region: "palmLeft" }), false);
    assert.equal(locks({ type: "own", region: "palmRight" }), false);
  });
});
