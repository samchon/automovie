import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanRigControlsMillimetreBounds } from "./humanRigControlsMillimetreBounds";

describe("humanRigControlsMillimetreBounds", () => {
  test("reads the jaw's opening and its symmetric lateral excursion", () => {
    // The 18-year model and the adopted lateral range in docs/anatomy/joint-range.md.
    assert.deepEqual(humanRigControlsMillimetreBounds("head.jaw.opening"), { minimum: 0, maximum: 52.9 });
    assert.deepEqual(humanRigControlsMillimetreBounds("head.jaw.lateralExcursion"), { minimum: -10.35, maximum: 10.35 });
  });
});
