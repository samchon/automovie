import { assert, test } from "../../../../../../test/src/support/unit";
import { humanTrunkSolvePrepareWindow } from "./humanTrunkSolvePrepareWindow";

test("Trunk window is one before its fall and zero after it", () => {
  const w = humanTrunkSolvePrepareWindow(10, 30);
  assert.equal(w(-5), 1);
  assert.equal(w(10), 1);
  assert.equal(w(30), 0);
  assert.equal(w(45), 0);
});

test("Trunk window falls by the smootherstep", () => {
  const w = humanTrunkSolvePrepareWindow(10, 30);
  for (const t of [0.25, 0.5, 0.8]) {
    const s: number = t ** 3 * (10 - 15 * t + 6 * t * t);
    assert.ok(Math.abs(w(10 + 20 * t) - (1 - s)) < 1e-15);
  }
});
