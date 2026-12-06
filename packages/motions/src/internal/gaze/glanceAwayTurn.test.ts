import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { glanceAwayTurn } from "./glanceAwayTurn";

test("turns a cardinal aversion along one unit axis, left positive and up positive", () => {
  assert.deepEqual(glanceAwayTurn("right", 1), [-1, 0]);
  assert.deepEqual(glanceAwayTurn("left", 1), [1, 0]);
  assert.deepEqual(glanceAwayTurn("down", 1), [0, -1]);
  assert.deepEqual(glanceAwayTurn("up", 1), [0, 1]);
});

test("turns a diagonal aversion down and toward the side, with unit length", () => {
  for (const side of [1, -1]) {
    const [left, up] = glanceAwayTurn("diagonal", side);
    assert.equal(Math.sign(left), side);
    assert.ok(up < 0);
    assert.ok(Math.abs(Math.hypot(left, up) - 1) < 1e-15);
  }
});
