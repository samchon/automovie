import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareDockingAttitude } from "./prepareDockingAttitude";

describe("prepareDockingAttitude", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const quarter = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };

  test("turns rest to rest along a smoothstep of the shortest arc", () => {
    const duration: number = 10;
    const attitude = prepareDockingAttitude(identity, quarter, 1 / duration);
    const start = attitude(0);
    assert.deepEqual(start.angularVelocity, { x: 0, y: 0, z: 0 });
    assert.ok(nclose(start.rotation.w, 1, 1e-15));
    const middle = attitude(duration / 2);
    assert.ok(nclose(middle.rotation.y, Math.sin(Math.PI / 8), 1e-15));
    assert.ok(nclose(middle.angularVelocity.y, (1.5 * (Math.PI / 2)) / duration, 1e-15));
    const end = attitude(duration);
    assert.ok(nclose(end.rotation.y, Math.SQRT1_2, 1e-15) && nclose(end.rotation.w, Math.SQRT1_2, 1e-15));
    assert.ok(nclose(end.angularVelocity.y, 0, 1e-15));
  });

  test("integrates its rate to the arc angle", () => {
    const attitude = prepareDockingAttitude(identity, quarter, 1 / 4);
    let integral: number = 0;
    const steps: number = 4000;
    for (let i: number = 0; i < steps; ++i) integral += attitude(((i + 0.5) * 4) / steps).angularVelocity.y * (4 / steps);
    assert.ok(nclose(integral, Math.PI / 2, 1e-7));
  });

  test("holds a fresh copy of an attitude already on its target, in either sign", () => {
    const attitude = prepareDockingAttitude(quarter, { x: -0, y: -Math.SQRT1_2, z: -0, w: -Math.SQRT1_2 }, 1);
    const held = attitude(0.5);
    assert.deepEqual(held.rotation, quarter);
    assert.deepEqual(held.angularVelocity, { x: 0, y: 0, z: 0 });
    held.rotation.y = 0;
    assert.deepEqual(attitude(0.5).rotation, quarter);
  });
});
