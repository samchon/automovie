import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { qclose } from "../../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { integrateMotionTrajectoryStepImplementation as integrateMotionTrajectoryStep } from "../motion-trajectory/integrateMotionTrajectoryStepImplementation";
import { leadPrepare } from "./leadPrepare";

const facingX = yaw(Math.PI / 2);
const facingZ = yaw(0);

describe("leadPrepare", () => {
  test("follows a straight path at the requested distance and holds both limits", () => {
    const read = leadPrepare({
      path: (t): IAutoMovieVector3 => ({ x: t, y: 0, z: 0 }),
      distance: 2,
      start: 0,
      end: 10,
    }).root;
    const middle = read(5);
    const waiting = read(1);
    assert.ok(vclose(middle.position, { x: 3, y: 0, z: 0 }, 1e-9));
    assert.ok(qclose(middle.rotation, facingX, 1e-9));
    assert.ok(vclose(waiting.position, { x: 0, y: 0, z: 0 }));
    assert.ok(qclose(waiting.rotation, facingX, 1e-9));
    assert.ok(vclose(read(12).position, { x: 8, y: 0, z: 0 }, 1e-9));
  });

  test("follows arc distance around a turn and gives the same roots in reverse order", () => {
    const radius = 5;
    const rate = 0.2;
    const position = (angle: number): IAutoMovieVector3 => ({
      x: radius * Math.sin(angle),
      y: 0,
      z: radius * Math.cos(angle),
    });
    const read = leadPrepare({
      path: (t) => position(rate * t),
      distance: 2,
      start: 0,
      end: 20,
    }).root;
    const angle = rate * 10 - 2 / radius;
    const middle = read(10);
    assert.ok(vclose(middle.position, position(angle), 1e-4));
    assert.ok(qclose(middle.rotation, yaw(angle + Math.PI / 2), 1e-4));
    const seconds = [3, 7, 1, 7, 9.5, 3];
    const first = seconds.map((t) => read(t).position);
    for (let i = seconds.length - 1; i >= 0; --i)
      assert.ok(vclose(read(seconds[i]!).position, first[i]!, 0));
  });

  test("keeps a zero-distance handle at the carrier", () => {
    const read = leadPrepare({
      path: (t): IAutoMovieVector3 => ({ x: 0.5 * t, y: 1, z: -t }),
      distance: 0,
      start: 0,
      end: 4,
    }).root;
    assert.ok(vclose(read(2.5).position, { x: 1.25, y: 1, z: -2.5 }, 1e-9));
  });

  test("keeps the outgoing corner direction and reads the carrier only at its prepared knots", () => {
    const tick = integrateMotionTrajectoryStep();
    let knots = 0;
    const read = leadPrepare({
      path: (t): IAutoMovieVector3 => {
        ++knots;
        const step = t / tick;
        return { x: Math.min(1, step / 2), y: 0, z: Math.max(0, (step - 4) / 2) };
      },
      distance: 1,
      start: 0,
      end: 8 * tick,
    }).root;
    assert.equal(knots, 9);
    for (const [step, x, z, rotation] of [
      [6, 1, 0, facingZ],
      [0, 0, 0, facingX],
      [7, 1, 0.5, facingZ],
      [5, 0.5, 0, facingX],
      [6, 1, 0, facingZ],
    ] as const) {
      const frame = read(step * tick);
      assert.ok(vclose(frame.position, { x, y: 0, z }, 1e-12));
      assert.ok(qclose(frame.rotation, rotation, 1e-12));
    }
    assert.equal(knots, 9);
  });
});

function yaw(angle: number): IAutoMovieQuaternion {
  return { x: 0, y: Math.sin(angle / 2), z: 0, w: Math.cos(angle / 2) };
}
