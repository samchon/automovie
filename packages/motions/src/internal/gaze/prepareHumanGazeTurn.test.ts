import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanGazeTurn } from "./prepareHumanGazeTurn";

test("times a head or trunk turn linearly in its amplitude either way", () => {
  // 4 ms per degree over a 150 ms base: 60 degrees take 0.39 s, 15 take 0.21 s.
  const turn = prepareHumanGazeTurn();
  assert.ok(Math.abs(turn(60) - 0.39) <= 1e-12);
  assert.ok(Math.abs(turn(-15) - 0.21) <= 1e-12);
  assert.equal(turn(0), 0.15);
});

test("reads the timing it is given", () => {
  const turn = prepareHumanGazeTurn({ saccadeBase: 9, saccadeRate: 9, turnBase: 0.1, turnRate: 0.02 });
  assert.ok(Math.abs(turn(-20) - 0.5) <= 1e-12);
});
