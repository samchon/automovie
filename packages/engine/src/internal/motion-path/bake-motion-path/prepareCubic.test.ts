import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareCubic } from "./prepareCubic";

describe("prepareCubic", () => {
  test("reads a straight evenly run cubic: point, unit tangent, speed and length", () => {
    const cubic = prepareCubic({ x: [0, 3, 0, 0], y: [0, 4, 0, 0], z: [1, 0, 0, 0] });
    assert.equal(cubic.straight, true);
    assert.deepEqual(cubic.point(0.5), { x: 1.5, y: 2, z: 1 });
    const tangent = cubic.tangent(0.3);
    assert.ok(Math.abs(tangent.x - 0.6) + Math.abs(tangent.y - 0.8) + Math.abs(tangent.z) < 1e-15);
    assert.equal(cubic.speed(0.9), 5);
    assert.ok(Math.abs(cubic.length(0, 1) - 5) < 1e-14);
    assert.ok(Math.abs(cubic.length(0.2, 0.6) - 2) < 1e-14);
  });

  test("measures the parabola (u, u^2, 0) to its closed-form length sqrt(5)/2 + asinh(2)/4", () => {
    const cubic = prepareCubic({ x: [0, 1, 0, 0], y: [0, 0, 1, 0], z: [0, 0, 0, 0] });
    assert.equal(cubic.straight, false);
    assert.ok(Math.abs(cubic.length(0, 1) - (Math.sqrt(5) / 2 + Math.asinh(2) / 4)) < 1e-9);
    assert.deepEqual(cubic.second(0.7), { x: 0, y: 2, z: 0 });
    assert.deepEqual(cubic.first(0.5), { x: 1, y: 1, z: 0 });
  });
});
