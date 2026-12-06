import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareArc } from "./prepareArc";

test("lays a chord of 2·(v/ω)·sin(ωt/2) on a level turn", () => {
  // 2 m/s turning 90°/s: after 1 s the chord is 2·(4/π)·sin(π/4) = 4√2/π.
  const p = prepareArc(2, 30, 90)(1);
  assert.equal(p.y, 0);
  assert.ok(Math.abs(Math.hypot(p.x, p.z) - (4 / Math.PI) * Math.SQRT2) <= 1e-12);
  // A whole circle returns to the start.
  const q = prepareArc(2, 30, 90)(4);
  assert.ok(Math.hypot(q.x, q.z) <= 1e-12);
});

test("joins the straight run as the turn rate vanishes", () => {
  const straight = prepareArc(3, 45, 0)(2);
  const slow = prepareArc(3, 45, 1e-6)(2);
  assert.ok(Math.abs(Math.hypot(straight.x, straight.z) - 6) <= 1e-12);
  assert.ok(Math.hypot(straight.x - slow.x, straight.z - slow.z) <= 1e-6);
});
