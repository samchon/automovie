import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { prepareStuntFallBlendYaw } from "./prepareStuntFallBlendYaw";

test("turns the short way round between fixed yaws", () => {
  const at = prepareStuntFallBlendYaw<undefined>(170, -170, {});
  assert.equal(at(0, undefined), 170);
  assert.equal(at(0.5, undefined), 180);
  assert.equal(at(1, undefined), 190);
  const back = prepareStuntFallBlendYaw<undefined>(-10, 30, {});
  assert.equal(back(0.25, undefined), 0);
});

test("turns toward a live end yaw the short way round", () => {
  const at = prepareStuntFallBlendYaw<number>(10, 0, { toYaw: (yaw: number): number => yaw });
  // 350 is 20 degrees below 10 the short way round.
  assert.equal(at(1, 350), -10);
  assert.equal(at(0.5, 350), 0);
  assert.equal(at(0.5, 90), 50);
});

test("follows a live heading at every weight", () => {
  const at = prepareStuntFallBlendYaw<number>(10, 80, { heading: (yaw: number): number => yaw });
  for (const weight of [0, 0.3, 1]) assert.equal(at(weight, -45), -45);
});
