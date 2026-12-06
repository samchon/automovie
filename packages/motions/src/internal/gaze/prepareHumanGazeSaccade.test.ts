import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanGazeSaccade } from "./prepareHumanGazeSaccade";

test("times a saccade linearly in its amplitude either way", () => {
  // 2.2 ms per degree over a 21 ms base: 30 degrees take 87 ms.
  const saccade = prepareHumanGazeSaccade();
  assert.ok(Math.abs(saccade(30) - 0.087) <= 1e-12);
  assert.equal(saccade(-30), saccade(30));
  assert.equal(saccade(0), 0.021);
});

test("reads the timing it is given", () => {
  const saccade = prepareHumanGazeSaccade({ saccadeBase: 0.05, saccadeRate: 0.01, turnBase: 9, turnRate: 9 });
  assert.ok(Math.abs(saccade(-12) - 0.17) <= 1e-12);
});
