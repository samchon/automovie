import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { noteHumanArmExcessExact } from "./noteHumanArmExcessExact";

describe("noteHumanArmExcessExact", () => {
  test("notes the exact excess of a probe outside its shape", () => {
    assert.equal(noteHumanArmExcessExact(-Infinity, -4, 0.004), -4);
    assert.equal(noteHumanArmExcessExact(-1, -4, 0.004), -1);
  });

  test("notes no bound for a probe on or inside its shape, whatever its excess", () => {
    for (const gap of [0, -0.002])
      assert.equal(noteHumanArmExcessExact(-1, -4, gap), Infinity);
  });
});
