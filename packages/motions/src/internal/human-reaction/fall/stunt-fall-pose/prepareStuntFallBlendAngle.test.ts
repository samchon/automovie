import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { prepareStuntFallBlendAngle } from "./prepareStuntFallBlendAngle";

test("interpolates linearly between fixed ends without wrapping", () => {
  const at = prepareStuntFallBlendAngle<undefined>(-80, 100, undefined, undefined);
  assert.equal(at(0, undefined), -80);
  assert.equal(at(0.5, undefined), 10);
  assert.equal(at(1, undefined), 100);
});

test("reads a live end from the input", () => {
  const toLive = prepareStuntFallBlendAngle<number>(0, 90, undefined, (x: number): number => 2 * x);
  assert.equal(toLive(1, 30), 60);
  assert.equal(toLive(0.5, 30), 30);
  const fromLive = prepareStuntFallBlendAngle<number>(0, 90, (x: number): number => x, undefined);
  assert.equal(fromLive(0, -20), -20);
  assert.equal(fromLive(0.5, -20), 35);
});
