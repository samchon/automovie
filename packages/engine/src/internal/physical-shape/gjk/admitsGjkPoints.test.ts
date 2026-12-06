import { assert, describe, it } from "../../../../../../tooling/test-runner/src/support/unit";
import { admitsGjkPoints } from "./admitsGjkPoints";

describe("admitsGjkPoints", () => {
  it("refuses only an empty core", () => {
    assert.equal(admitsGjkPoints([]), false);
    assert.equal(admitsGjkPoints([{ x: 0, y: 0, z: 0 }]), true);
  });
});
