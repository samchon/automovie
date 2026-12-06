import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareCycle } from "./prepareCycle";

describe("prepareCycle", () => {
  const footfalls = [{ effector: "left", touchdown: 0.25, duty: 0.6 }];
  const cycle = prepareCycle("gait", 1.75, footfalls, {
    turns: (t: number): number => 1.75 + t,
    period: (): number => 1,
    when: (turns: number): number => turns - 1.75,
  });
  test("reads the phase as the fractional part of the turns", () => {
    assert.equal(cycle.phase(0), 0.75);
    assert.equal(cycle.phase(0.5), 0.25);
    assert.equal(cycle.phase(2.25), 0);
  });
  test("counts the wraps through 0 since the offset's whole turn", () => {
    assert.equal(cycle.count(0), 0);
    assert.equal(cycle.count(0.25), 1);
    assert.equal(cycle.count(3.24), 3);
  });
  test("publishes the name, the reader's functions and the footfalls", () => {
    assert.equal(cycle.name, "gait");
    assert.equal(cycle.when(3), 1.25);
    assert.equal(cycle.footfalls(3), footfalls);
  });
});
