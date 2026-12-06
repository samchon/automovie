import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareMagnusLeg } from "./prepareMagnusLeg";

describe("prepareMagnusLeg", (): void => {
  test("curves a spinning ball under Magnus lift and stops at the first plane hit", (): void => {
    // Launch along +Z at 10 m/s from y = 1 m in zero gravity with liftRate = (0, 1, 0):
    // cross((0, 1, 0), (0, 0, 10)) = (+10, 0, 0) curves the ball toward +X!
    const curved = prepareMagnusLeg({
      origin: { x: 0, y: 1, z: 0 },
      velocity: { x: 0, y: 0, z: 10 },
      gravity: { x: 0, y: 0, z: 0 },
      radius: 0.1,
      span: 0.5,
      planes: [],
      liftRate: { x: 0, y: 1, z: 0 },
      turnRate: 1,
      halflife: 10,
      spinAt: (t: number) => ({ x: 0, y: 20 - t, z: 0 }),
    });
    assert.equal(curved.hit, Infinity);
    assert.equal(curved.plane, -1);
    const endState = curved.state(0.5);
    assert.ok(endState.position.x > 0.5);
    assert.deepEqual(endState.angular, { x: 0, y: 19.5, z: 0 });

    // Dropping onto y = 0 from y = 1.1 m with vy = -2 m/s, g = 0, radius = 0.1 m hits plane 0 at t = 0.5 s.
    const hitting = prepareMagnusLeg({
      origin: { x: 0, y: 1.1, z: 0 },
      velocity: { x: 0, y: -2, z: 0 },
      gravity: { x: 0, y: 0, z: 0 },
      radius: 0.1,
      span: 2,
      planes: [{ point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 1, z: 0 } }],
      liftRate: { x: 0, y: 0, z: 0 },
      turnRate: 0,
      halflife: 10,
      spinAt: () => ({ x: 0, y: 0, z: 0 }),
    });
    assert.equal(hitting.plane, 0);
    assert.ok(Math.abs(hitting.hit - 0.5) <= 1e-9);
    // Clamps queries past hit time to the hit position y = 0.1 m.
    assert.ok(Math.abs(hitting.state(1.5).position.y - 0.1) <= 1e-9);
  });

  test("refuses an infinite flight span or turn rate", (): void => {
    assert.throws(
      (): unknown =>
        prepareMagnusLeg({
          origin: { x: 0, y: 1, z: 0 },
          velocity: { x: 0, y: 0, z: 1 },
          gravity: { x: 0, y: 0, z: 0 },
          radius: 0.1,
          span: Infinity,
          planes: [],
          liftRate: { x: 0, y: 0, z: 0 },
          turnRate: 1,
          halflife: 1,
          spinAt: () => ({ x: 0, y: 0, z: 0 }),
        }),
      /representable lift/,
    );
  });
});
