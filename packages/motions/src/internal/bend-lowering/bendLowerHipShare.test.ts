import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { bendLowerHipShare } from "./bendLowerHipShare";

const body = { measure: { ankleHeight: 0.07, shank: 0.43, thigh: 0.43 } };
const rad: number = Math.PI / 180;

test("keeps the whole standing hip height with straight knees", () => {
  assert.equal(bendLowerHipShare(body, 0, 0), 1);
});

test("splits the knee flexion equally between the shank and the thigh while the ankle allows", () => {
  // 40 degrees of knee: the shank and the thigh each tilt 20, within the 28 the ankle allows.
  const expected: number = (0.07 + 0.43 * Math.cos(20 * rad) + 0.43 * Math.cos(20 * rad)) / 0.93;
  assert.ok(Math.abs(bendLowerHipShare(body, 40, 0) - expected) < 1e-15);
});

test("caps the shank's tilt at the crouching ankle's 28 degrees plus the heel lift, the thigh taking the rest", () => {
  const capped: number = (0.07 + 0.43 * Math.cos(28 * rad) + 0.43 * Math.cos(62 * rad)) / 0.93;
  assert.ok(Math.abs(bendLowerHipShare(body, 90, 0) - capped) < 1e-15);
  const lifted: number = (0.07 + 0.43 * Math.cos(38 * rad) + 0.43 * Math.cos(52 * rad)) / 0.93;
  assert.ok(Math.abs(bendLowerHipShare(body, 90, 10) - lifted) < 1e-15);
});
