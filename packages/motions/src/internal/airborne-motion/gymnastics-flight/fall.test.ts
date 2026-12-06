import { AutoMovieEngineGravity } from "@automovie/engine";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { fall } from "./fall";

const G: number = AutoMovieEngineGravity.STANDARD;

test("times the descending crossing of a ballistic centre", () => {
  // Dropped from rest, g/2 below takes 1 s; launched at g up, it returns in 2 s.
  assert.ok(Math.abs(fall(0, 0, -G / 2)! - 1) <= 1e-12);
  assert.ok(Math.abs(fall(0, G, 0)! - 2) <= 1e-12);
  // 3/8 g up lies below the g/2 apex: down through it at 1 + √(1/4) s.
  assert.ok(Math.abs(fall(0, G, (3 * G) / 8)! - 1.5) <= 1e-12);
});

test("refuses a height above the apex or reached only before the launch", () => {
  assert.equal(fall(0, G, G), null);
  assert.equal(fall(0, -10, 1), null);
});
