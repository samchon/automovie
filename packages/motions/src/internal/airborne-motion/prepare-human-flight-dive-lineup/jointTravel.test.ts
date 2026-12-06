import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { jointTravel } from "./jointTravel";

const BASE = { root: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, roll: 0, limbs: {} };

test("sums every axis change of every bone either posture sets, in radians", () => {
  // hips 10 + 5 and chest 20 + 30 + 40 degrees: 105 degrees.
  const travel: number = jointTravel(
    { ...BASE, joints: { hips: [10, 0, 0], chest: [20, -30, 40] } },
    { ...BASE, joints: { hips: [0, 5, 0] } },
  );
  assert.ok(Math.abs(travel - (105 * Math.PI) / 180) <= 1e-12);
});

test("is symmetric and zero between equal postures", () => {
  const a = { ...BASE, joints: { hips: [3, 4, 5] as [number, number, number] } };
  const b = { ...BASE, joints: { spine: [1, 1, 1] as [number, number, number] } };
  assert.equal(jointTravel(a, b), jointTravel(b, a));
  assert.equal(jointTravel(a, a), 0);
});
