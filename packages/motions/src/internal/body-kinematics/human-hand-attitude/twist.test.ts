import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { twist } from "./twist";

const Y = { x: 0, y: 1, z: 0 };
const about = (axis: { x: number; y: number; z: number }, degrees: number) => {
  const h: number = (degrees * Math.PI) / 360;
  return { x: axis.x * Math.sin(h), y: axis.y * Math.sin(h), z: axis.z * Math.sin(h), w: Math.cos(h) };
};

test("reads a pure turn about the axis as its angle, with sign", () => {
  assert.ok(Math.abs(twist(about(Y, 40), Y) - 40) < 1e-12);
  assert.ok(Math.abs(twist(about(Y, -75), Y) + 75) < 1e-12);
});

test("ignores a swing perpendicular to the axis and the quaternion's sign and scale", () => {
  assert.ok(Math.abs(twist(about({ x: 1, y: 0, z: 0 }, 50), Y)) < 1e-12);
  const q = about(Y, 30);
  assert.ok(Math.abs(twist({ x: -2 * q.x, y: -2 * q.y, z: -2 * q.z, w: -2 * q.w }, Y) - 30) < 1e-12);
});
