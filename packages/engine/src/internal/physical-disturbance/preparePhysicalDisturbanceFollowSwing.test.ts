import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalDisturbanceFollowSwing } from "./preparePhysicalDisturbanceFollowSwing";

describe("preparePhysicalDisturbanceFollowSwing", () => {
  const swing = preparePhysicalDisturbanceFollowSwing({
    limb: 1,
    start: 1,
    end: 1.5,
    from: { position: { x: 0, z: 0.1 }, velocity: { x: 0.2, z: 0 } },
    to: { x: 0.3, z: 0.1 },
  });
  const near = (a: { x: number; z: number }, b: { x: number; z: number }): boolean =>
    Math.abs(a.x - b.x) < 1e-12 && Math.abs(a.z - b.z) < 1e-12;

  test("keeps the swing's fields", () => {
    assert.equal(swing.limb, 1);
    assert.deepEqual(swing.to, { x: 0.3, z: 0.1 });
  });

  test("leaves from its state and arrives at rest on its target", () => {
    const start = swing.at(1);
    assert.ok(near(start.position, { x: 0, z: 0.1 }));
    assert.ok(near(start.velocity, { x: 0.2, z: 0 }));
    const arrival = swing.at(1.5 - 1e-12);
    assert.ok(Math.abs(arrival.position.x - 0.3) < 1e-9);
  });

  test("rests on the target once it ends", () => {
    assert.deepEqual(swing.at(1.5), { position: { x: 0.3, z: 0.1 }, velocity: { x: 0, z: 0 } });
    assert.deepEqual(swing.at(9), { position: { x: 0.3, z: 0.1 }, velocity: { x: 0, z: 0 } });
  });
});
