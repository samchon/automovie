import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { createHumanArmExcess } from "../solver/createHumanArmExcess";
import { note } from "./note";

describe("note", () => {
  test("raises only the asked bucket to the larger bound", () => {
    const into = createHumanArmExcess();
    note(into, 4, -2);
    note(into, 4, -3);
    note(into, 4, 1);
    assert.deepEqual(into.values, [-Infinity, -Infinity, -Infinity, -Infinity, 1, -Infinity, -Infinity]);
  });
});
