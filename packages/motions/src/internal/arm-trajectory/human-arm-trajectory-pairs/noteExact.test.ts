import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { createHumanArmExcess } from "../solver/createHumanArmExcess";
import { noteExact } from "./noteExact";

describe("noteExact", () => {
  test("notes a clear probe's excess in its bucket alone", () => {
    const into = createHumanArmExcess();
    noteExact(into, 2, -5, 0.005);
    assert.deepEqual(into.values, [-Infinity, -Infinity, -5, -Infinity, -Infinity, -Infinity, -Infinity]);
  });

  test("leaves the bucket unbounded once a probe lies inside its shape", () => {
    const into = createHumanArmExcess();
    noteExact(into, 6, -5, -0.001);
    noteExact(into, 6, -7, 0.007);
    assert.equal(into.values[6], Infinity);
  });
});
