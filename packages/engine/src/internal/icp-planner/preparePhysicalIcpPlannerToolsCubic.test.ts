import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalIcpPlannerToolsCubic } from "./preparePhysicalIcpPlannerToolsCubic";

describe("preparePhysicalIcpPlannerToolsCubic", () => {
  const cubic = {
    duration: 2,
    initial: { x: 0, z: 1 },
    initialVelocity: { x: 1, z: 0 },
    final: { x: 4, z: -1 },
    finalVelocity: { x: -1, z: 2 },
  };
  const at = preparePhysicalIcpPlannerToolsCubic(cubic);
  const close = (a: number, b: number): boolean => Math.abs(a - b) < 1e-12;

  test("meets both ends with their rates", () => {
    const start = at(0);
    assert.deepEqual(start.position, cubic.initial);
    assert.deepEqual(start.velocity, cubic.initialVelocity);
    const end = at(2);
    assert.ok(close(end.position.x, 4) && close(end.position.z, -1));
    assert.ok(close(end.velocity.x, -1) && close(end.velocity.z, 2));
  });

  test("passes the Hermite midpoint", () => {
    // p(T/2) = (p0 + p1) / 2 + T (v0 - v1) / 8; v(T/2) = 3 (p1 - p0) / (2T) - (v0 + v1) / 4.
    const mid = at(1);
    assert.ok(close(mid.position.x, 2 + (2 * 2) / 8));
    assert.ok(close(mid.position.z, 0 + (2 * -2) / 8));
    assert.ok(close(mid.velocity.x, (3 * 4) / 4 - 0 / 4));
    assert.ok(close(mid.velocity.z, (3 * -2) / 4 - 2 / 4));
  });

  test("holds each end still outside its interval", () => {
    assert.deepEqual(at(-1), { position: cubic.initial, velocity: { x: 0, z: 0 } });
    assert.deepEqual(at(3), { position: cubic.final, velocity: { x: 0, z: 0 } });
  });

  test("reads an instant cubic as its initial state", () => {
    const instant = preparePhysicalIcpPlannerToolsCubic({ ...cubic, duration: 0 });
    assert.deepEqual(instant(0), { position: cubic.initial, velocity: cubic.initialVelocity });
  });
});
