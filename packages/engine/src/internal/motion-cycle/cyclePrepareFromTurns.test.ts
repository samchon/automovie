import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { cyclePrepareFromTurns } from "./cyclePrepareFromTurns";

describe("cyclePrepareFromTurns", () => {
  test("publishes the caller's clock with its offset as the count base", () => {
    const turns = (t: number): number => 2.5 + t * t;
    const cycle = cyclePrepareFromTurns({ name: "t", turns, period: () => 1, when: () => 0, offset: 2.5 });
    assert.equal(cycle.turns, turns);
    assert.equal(cycle.phase(1), 0.5);
    assert.equal(cycle.count(1), 1);
    assert.deepEqual(cycle.footfalls(0), []);
  });
  test("counts from zero without an offset", () => {
    const cycle = cyclePrepareFromTurns({ name: "t", turns: (t: number): number => t, period: () => 1, when: () => 0 });
    assert.equal(cycle.count(2.5), 2);
  });
});
