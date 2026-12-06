import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { constantPhysicalDisturbanceForm } from "./constantPhysicalDisturbanceForm";

describe("constantPhysicalDisturbanceForm", () => {
  test("is one exponential piece with no growing term from the start", () => {
    assert.deepEqual(constantPhysicalDisturbanceForm(0.25, { x: 1, z: 2 }), [
      { kind: "exp", start: 0.25, q: { x: 1, z: 2 }, r: { x: 0, z: 0 } },
    ]);
  });
});
