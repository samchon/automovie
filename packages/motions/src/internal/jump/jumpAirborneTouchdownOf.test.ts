import type { IAutoMovieHumanPostureRotation } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { jumpAirborneTouchdownOf } from "./jumpAirborneTouchdownOf";

const ABOUT = { x: 0, y: 1, z: 0 };

test("reads a quarter turn about up as its axis and 90 degrees", () => {
  const s: number = Math.SQRT1_2;
  const touch: IAutoMovieHumanPostureRotation = { about: ABOUT, turn: { x: 0, y: s, z: 0, w: s } };
  const out = jumpAirborneTouchdownOf(touch);
  assert.equal(out.about, ABOUT);
  assert.ok(Math.abs(out.angle - 90) <= 1e-12);
  assert.ok(Math.abs(out.axis.y - 1) <= 1e-12 && Math.abs(out.axis.x) <= 1e-12 && Math.abs(out.axis.z) <= 1e-12);
});

test("reads the negated quaternion as the same short turn", () => {
  const s: number = Math.SQRT1_2;
  const out = jumpAirborneTouchdownOf({ about: ABOUT, turn: { x: 0, y: -s, z: 0, w: -s } });
  assert.ok(Math.abs(out.angle - 90) <= 1e-12);
  assert.ok(Math.abs(out.axis.y - 1) <= 1e-12);
});

test("reads no turn as a zero angle", () => {
  assert.equal(jumpAirborneTouchdownOf({ about: ABOUT, turn: { x: 0, y: 0, z: 0, w: 1 } }).angle, 0);
});
