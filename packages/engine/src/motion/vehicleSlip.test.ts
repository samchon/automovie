import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineMotionVehicle as Vehicle } from "../index";

const chassis = {
  wheelbase: 3,
  rear: 1,
  track: 2,
  front: 1.5,
  friction: 1,
  peak: 10,
};
const straight = {
  curvature: 0,
  angle: 30,
  speed: 4,
  acceleration: 0,
  handbrake: false,
};
const tolerance = 1e-12;

describe("AutoMovieEngineMotionVehicle.prepareSlip", () => {
  test("projects straight rolling speed and locks the rear tires on demand", () => {
    const slip = Vehicle.prepareSlip(chassis);
    const free = slip(straight);
    const locked = slip({ ...straight, handbrake: true });
    assert.ok(free.success && locked.success);
    assert.ok(nclose(free.value.steer.mean, -30, tolerance));
    assert.ok(nclose(free.value.wheel, 2 * Math.sqrt(3), tolerance));
    assert.equal(locked.value.wheel, 0);
  });

  test("aligns reversing front tires with their different contact velocities", () => {
    const slip = Vehicle.prepareSlip(chassis);
    const result = slip({
      ...straight,
      curvature: 0.6,
      speed: 2,
      angle: -90,
      reverse: true,
    });
    assert.ok(result.success);
    const { steer, wheel, rear, held } = result.value;
    // A quarter-turn gives front-axle lateral speed -0.1 and longitudinal
    // speeds 1.5 and 0.3 at the two tires.
    const degrees = 180 / Math.PI;
    assert.ok(nclose(steer.left, -degrees * Math.atan(1 / 15), tolerance));
    assert.ok(nclose(steer.right, -degrees * Math.atan(1 / 3), tolerance));
    assert.ok(nclose(steer.mean, -degrees * Math.atan(1 / 9), tolerance));
    assert.ok(nclose(steer.radius, Math.sqrt(370) / 6, tolerance));
    assert.ok(nclose(wheel, -1.8, tolerance));
    assert.ok(nclose(rear, degrees * Math.atan(17 / 9), tolerance));
    assert.equal(held, false);
  });

  test("reduces to Ackermann at zero slip in either travel direction", () => {
    const slip = Vehicle.prepareSlip(chassis);
    const ackermann = Vehicle.prepareAckermann(chassis);
    for (const reverse of [false, true]) {
      const path = { ...straight, angle: 0, curvature: 0.1, reverse };
      const expected = ackermann(path);
      const result = slip(path);
      assert.ok(expected.success && result.success);
      assert.deepEqual(result.value.steer, expected.value);
    }
  });

  test("identifies the limiting radius, grip, and axle direction", () => {
    const slip = Vehicle.prepareSlip(chassis);
    const cases = [
      [{ ...straight, curvature: 2 }, "radius"],
      [{ ...straight, curvature: 0.1, speed: 20 }, "friction"],
      [{ ...straight, angle: 91 }, "angle"],
    ] as const;
    for (const [path, type] of cases) {
      const result = slip(path);
      assert.ok(!result.success);
      assert.equal(result.type, type);
    }
  });
});
