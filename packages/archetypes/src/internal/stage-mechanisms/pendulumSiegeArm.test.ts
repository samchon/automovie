import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { pendulumSiegeArm } from "./pendulumSiegeArm";

function close(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-12 * Math.max(1, Math.abs(expected)), `${actual} is not ${expected}`);
}

test("sums a uniform beam's, a counterweight's and a stone's moments about the axle", (): void => {
  // A 4 kg beam 3 m long and 1 m short, 100 kg at the short end, 10 kg at the long.
  const arm = pendulumSiegeArm({ armLength: 3, shortArm: 1, armMass: 4, counterweight: 100, projectile: 10 });
  // The beam's ∫ x² dm over [-1, 3] is 4·(27 + 1)/(3·4).
  close(arm.moment, (4 * 28) / 12 + 100 * 1 + 10 * 9);
  close(arm.mass, 114);
  // Centre (4·1 - 100·1 + 10·3)/114 on the short side: the long end hangs up a quarter turn.
  close(arm.arm, 66 / 114);
  assert.equal(arm.rest, 90);
});

test("hangs an arm without a counterweight long end down", (): void => {
  const arm = pendulumSiegeArm({ armLength: 3, shortArm: 1, armMass: 4, projectile: 10 });
  close(arm.moment, (4 * 28) / 12 + 10 * 9);
  close(arm.mass, 14);
  close(arm.arm, (4 * 1 + 10 * 3) / 14);
  assert.equal(arm.rest, -90);
});
