import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { bakeMotionPath } from "./bakeMotionPath";
import { prepareCubic } from "./bake-motion-path/prepareCubic";
import { prepareLeafSample } from "./prepareLeafSample";

const roll = (degrees: number) => ({ x: 0, y: 0, z: Math.sin((degrees * Math.PI) / 360), w: Math.cos((degrees * Math.PI) / 360) });

describe("prepareLeafSample", () => {
  test("reads the parabola (u, u^2, 0) at its vertex: curvature 2 toward +Y", () => {
    const segment = { x: [0, 1, 0, 0], y: [0, 0, 1, 0], z: [0, 0, 0, 0] };
    const bake = bakeMotionPath([segment], { x: 0, y: 0, z: 1 });
    const sample = prepareLeafSample(bake.leaves[0]!, prepareCubic(segment), () => 0, 0, roll)(0, 0);
    assert.deepEqual(sample.point, { x: 0, y: 0, z: 0 });
    assert.ok(Math.abs(sample.tangent.x - 1) < 1e-15);
    assert.ok(Math.abs(sample.curvature.y - 2) < 1e-15 && Math.abs(sample.curvature.x) < 1e-15);
  });

  test("removes the tangential part of the bend: the curvature stays square to the tangent", () => {
    const segment = { x: [0, 1, 0, 0], y: [0, 0, 1, 0], z: [0, 0, 0, 0] };
    const bake = bakeMotionPath([segment], { x: 0, y: 0, z: 1 });
    const sample = prepareLeafSample(bake.leaves[0]!, prepareCubic(segment), () => 0, 0, roll)(0.5, 0.6);
    const { tangent, curvature } = sample;
    assert.ok(Math.abs(tangent.x * curvature.x + tangent.y * curvature.y + tangent.z * curvature.z) < 1e-15);
    // κ = |y''| / (1 + y'^2)^(3/2) = 2 / 2^(3/2) at u = 1/2.
    assert.ok(Math.abs(Math.hypot(curvature.x, curvature.y, curvature.z) - 2 / 2 ** 1.5) < 1e-14);
    assert.equal(sample.distance, 0.6);
  });

  test("rolls the carried frame by the tilt plus the twist accrued over the distance", () => {
    const segment = { x: [0, 0, 0, 0], y: [0, 0, 0, 0], z: [0, 4, 0, 0] };
    const bake = bakeMotionPath([segment], { x: 0, y: 1, z: 0 });
    const sample = prepareLeafSample(bake.leaves[0]!, prepareCubic(segment), () => 30, 15, roll)(0.5, 2);
    // 30 + 15 * 2 = 60 degrees about the forward axis.
    const sign: number = Math.sign(sample.rotation.w);
    assert.ok(Math.abs(sign * sample.rotation.z - 0.5) < 1e-15 && Math.abs(sign * sample.rotation.w - Math.sqrt(3) / 2) < 1e-15);
  });
});
