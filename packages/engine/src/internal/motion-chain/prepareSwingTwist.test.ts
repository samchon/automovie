import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { qclose } from "../../../../../tooling/test-runner/src/support/numeric/qclose";
import { prepareSwingTwist } from "./prepareSwingTwist";

const axis = { x: 0, y: 2, z: 0 };
const rad = (degrees: number): number => (degrees * Math.PI) / 180;
const about = (x: number, y: number, z: number, degrees: number) => ({
  x: x * Math.sin(rad(degrees) / 2),
  y: y * Math.sin(rad(degrees) / 2),
  z: z * Math.sin(rad(degrees) / 2),
  w: Math.cos(rad(degrees) / 2),
});
/** Hamilton product. */
function multiply(a: ReturnType<typeof about>, b: ReturnType<typeof about>) {
  return {
    x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
    y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
    z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
    w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
  };
}

describe("prepareSwingTwist", () => {
  test("keeps an articulation inside both the reach and the twist interval", () => {
    const q = multiply(about(0, 0, 1, 20), about(0, 1, 0, 10));
    assert.equal(prepareSwingTwist(axis, 30, { min: -15, max: 15 })(q), q);
  });

  test("holds the swing at the reach and the twist within its interval, swing after twist", () => {
    const q = multiply(about(1, 0, 0, 70), about(0, 1, 0, -50));
    const held = prepareSwingTwist(axis, 30, { min: -15, max: 15 })(q);
    assert.ok(qclose(held, multiply(about(1, 0, 0, 30), about(0, 1, 0, -15)), 1e-12));
  });

  test("reads a twist past a half turn on the short side", () => {
    // 200 degrees about the axis is -160.
    const turned = about(0, 1, 0, 200);
    assert.equal(prepareSwingTwist(axis, 90, { min: -170, max: 170 })(turned), turned);
    const clamped = prepareSwingTwist(axis, 90, { min: -150, max: 150 })(about(0, 1, 0, 200));
    assert.ok(qclose(clamped, about(0, 1, 0, -150), 1e-12));
  });

  test("holds a half-turn swing at the reach about its own axis, with no twist to read", () => {
    const held = prepareSwingTwist(axis, 45, { min: -10, max: 10 })({ x: 0, y: 0, z: 1, w: 0 });
    assert.ok(qclose(held, about(0, 0, 1, 45), 1e-12));
  });
});
