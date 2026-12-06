import { AutoMovieEngineGravity } from "@automovie/engine";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { fall } from "./fall";
import { prepareAt } from "./prepareAt";

const G: number = AutoMovieEngineGravity.STANDARD;

/** Rounding of a few products at metre and second magnitudes. */
const ROUNDING: number = 1e-12;

test("flies a parabola that peaks at vy/g and returns to launch height at twice that", () => {
  // Launched upward at g * 0.8 m/s, the centre peaks at 0.8 s, g * 0.32 m up.
  const from = { x: 1, y: 2, z: -3 };
  const at = prepareAt(from, { x: -2, y: G * 0.8, z: 3 });
  assert.deepEqual(at(0), from);
  const apex = at(0.8);
  assert.ok(Math.abs(apex.y - (2 + G * 0.32)) <= ROUNDING);
  const landed = at(1.6);
  assert.ok(Math.abs(landed.y - 2) <= ROUNDING);
  // The floor path is linear in time, and heights mirror about the apex.
  assert.ok(Math.abs(landed.x - (1 - 3.2)) <= ROUNDING && Math.abs(landed.z - (-3 + 4.8)) <= ROUNDING);
  for (const tau of [0.1, 0.35, 0.8])
    assert.ok(Math.abs(at(0.8 - tau).y - at(0.8 + tau).y) <= ROUNDING, `${tau}`);
});

test("times the descending crossing of a height, or none above the apex", () => {
  // Launched at g m/s, the apex is g/2 m up at 1 s; three quarters of it is
  // crossed rising at 0.5 s and falling at 1.5 s, and the fall takes the latter.
  assert.ok(Math.abs(fall(0, G, (3 * G) / 8)! - 1.5) <= ROUNDING);
  assert.ok(Math.abs(fall(0, G, G / 2)! - 1) <= ROUNDING);
  assert.equal(fall(0, G, G), null);
  // Dropped from 2 m, the centre reaches the floor at sqrt(4 / g).
  assert.ok(Math.abs(fall(2, 0, 0)! - Math.sqrt(4 / G)) <= ROUNDING);
  // Already at the height and moving down: no later crossing.
  assert.equal(fall(1, -1, 1), null);
});

test("agrees with the parabola at the crossing it times", () => {
  const at = prepareAt({ x: 0, y: 0.5, z: 0 }, { x: 1, y: 3, z: 0 });
  const t: number = fall(0.5, 3, 0.9)!;
  assert.ok(Math.abs(at(t).y - 0.9) <= ROUNDING);
  // And the point after it is lower: it is the descending root.
  assert.ok(at(t + 0.01).y < 0.9);
});
