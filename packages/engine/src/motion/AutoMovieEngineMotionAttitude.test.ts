import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import {
  AutoMovieEngineMotionAttitude as Attitude,
  AutoMovieEngineQuaternion,
} from "../index";

const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const gravity: IAutoMovieVector3 = { x: 0, y: -10, z: 0 };
const forward: IAutoMovieVector3 = { x: 0, y: 0, z: 3 };
const identity: IAutoMovieQuaternion = { ...zero, w: 1 };
const tolerance = 1e-12;

describe("AutoMovieEngineMotionAttitude.prepareCoordinated", () => {
  test("stands level at rest and tilts according to lateral and forward acceleration", () => {
    const sample = Attitude.prepareCoordinated(gravity);
    const rest = sample({ acceleration: zero, forward });
    assert.ok(rest.success);
    assert.ok(qclose(rest.value.rotation, identity, tolerance));
    assert.ok(nclose(rest.value.tilt, 0, 1e-9));
    assert.ok(nclose(rest.value.bank, 0, 1e-9));
    assert.ok(nclose(rest.value.load, 1, tolerance));

    const turn = sample({ acceleration: { x: 8, y: 0, z: 0 }, forward });
    assert.ok(turn.success);
    const bank = (Math.atan(0.8) * 180) / Math.PI;
    assert.ok(nclose(turn.value.bank, bank, 1e-9));
    assert.ok(nclose(turn.value.tilt, bank, 1e-9));
    assert.ok(nclose(turn.value.load, Math.hypot(1, 0.8), tolerance));

    const drive = sample({ acceleration: { x: 0, y: 0, z: 10 }, forward });
    assert.ok(drive.success);
    assert.ok(nclose(drive.value.tilt, 45, 1e-9));
    assert.ok(nclose(drive.value.bank, 0, 1e-9));
    assert.ok(
      vclose(
        AutoMovieEngineQuaternion.rotateVector(drive.value.rotation, { x: 0, y: 1, z: 0 }),
        { x: 0, y: Math.SQRT1_2, z: Math.SQRT1_2 },
        tolerance,
      ),
    );
  });

  test("refuses free fall and a forward axis aligned with the supporting force", () => {
    const sample = Attitude.prepareCoordinated(gravity);
    const falling = sample({ acceleration: gravity, forward });
    assert.ok(!falling.success);
    assert.equal(falling.type, "freefall");
    assert.equal(falling.axis, "acceleration");
    const aligned = sample({ acceleration: zero, forward: { x: 0, y: 2, z: 0 } });
    assert.ok(!aligned.success);
    assert.equal(aligned.type, "forward");
    assert.equal(aligned.axis, "forward");
  });
});

describe("AutoMovieEngineMotionAttitude.prepareSlew", () => {
  const limits = { start: 2, rate: 60, acceleration: 120, jerk: 600 };
  const goal = yaw(90);

  test("joins both attitudes at rest and reports the derivative of displayed rotation", () => {
    const plan = Attitude.prepareSlew({ from: identity, to: goal, ...limits });
    // Two 0.7-second ramps cover 42 degrees, leaving 0.8 seconds of cruise.
    assert.equal(plan.start, 2);
    assert.ok(nclose(plan.end, 4.2, tolerance));
    assert.ok(nclose(plan.angle, 90, 1e-9));
    assert.ok(qclose(plan.at(1).rotation, identity, tolerance));
    assert.ok(qclose(plan.at(3.1).rotation, yaw(45), tolerance));
    assert.ok(qclose(plan.at(plan.end + 1).rotation, goal, tolerance));
    assert.ok(vclose(plan.at(plan.end).angularVelocity, zero, tolerance));
    for (const t of [2.1, 2.4, 3.1, plan.end - 0.2]) {
      const step = 1e-5;
      const rate = separation(plan.at(t - step).rotation, plan.at(t + step).rotation) / (2 * step);
      assert.ok(vclose(plan.at(t).angularVelocity, { x: 0, y: rate, z: 0 }, 1e-4));
    }
  });

  test("uses the same short arc for either quaternion sign and holds zero-angle slews", () => {
    const far = Attitude.prepareSlew({
      from: identity,
      to: { x: -goal.x, y: -goal.y, z: -goal.z, w: -goal.w },
      ...limits,
    });
    assert.ok(nclose(far.angle, 90, 1e-9));
    assert.ok(far.at(3.1).angularVelocity.y > 0);
    const still = Attitude.prepareSlew({ from: goal, to: goal, ...limits });
    assert.equal(still.end, 2);
    assert.ok(qclose(still.at(3).rotation, goal, tolerance));
  });
});

describe("AutoMovieEngineMotionAttitude.prepareLimit", () => {
  test("bounds each angular speed and reads prepared arcs without fetching new inputs", () => {
    let requests = 0;
    const target = yaw(90);
    const speeds = [90, 45];
    const prepared = Attitude.prepareLimit({
      rotations: (t): IAutoMovieQuaternion[] => {
        ++requests;
        const demanded = t <= 1 ? identity : target;
        return [demanded, demanded];
      },
      speeds,
      start: 1,
      end: 2,
    });
    assert.equal(requests, 241);
    assert.ok(nclose(prepared.remaining[0]!, 0, 1e-6));
    assert.ok(nclose(prepared.remaining[1]!, 45, 1e-6));
    for (const [joint, speed] of speeds.entries())
      assert.ok(nclose(prepared.lag[joint]!, 90 - speed / 240, 1e-6));

    const mid = prepared.at(1.5);
    assert.ok(qclose(mid[0]!, yaw(45), tolerance));
    assert.ok(qclose(mid[1]!, yaw(22.5), tolerance));
    for (let i = 0; i < 100; ++i) {
      const left = prepared.at(1 + i / 100);
      const right = prepared.at(1 + (i + 1) / 100);
      for (const [joint, speed] of speeds.entries())
        assert.ok(
          separation(left[joint]!, right[joint]!) <=
            ((speed * Math.PI) / 180) * 0.01 + 1e-7,
        );
    }
    assert.ok(qclose(prepared.at(2)[0]!, target, tolerance));
    assert.ok(qclose(prepared.at(1)[0]!, identity, tolerance));
    assert.ok(qclose(prepared.at(1.5)[1]!, mid[1]!, tolerance));
    assert.equal(requests, 241);
    assert.ok(qclose(prepared.at(0.5)[0]!, identity, tolerance));
    assert.ok(qclose(prepared.at(2.5)[1]!, target, tolerance));
  });
});

function yaw(degrees: number): IAutoMovieQuaternion {
  const half = (degrees * Math.PI) / 360;
  return { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) };
}

function separation(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): number {
  const near = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z, a.w - b.w);
  const far = Math.hypot(a.x + b.x, a.y + b.y, a.z + b.z, a.w + b.w);
  return 4 * Math.asin(Math.min(near, far) / 2);
}
