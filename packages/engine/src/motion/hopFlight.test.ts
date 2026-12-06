import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineMotionHop as Hop } from "../index";

const gravity = 9.80665;
const apex = 0.45;
const leg = 0.6;
const speed = Math.sqrt(2 * gravity * apex);
const rise = speed / gravity;
const origin = { x: -2, y: 1, z: 5 };
const launch = { ...origin, y: origin.y + leg };
const tolerance = 1e-12;

describe("AutoMovieEngineMotionHop.prepare", () => {
  test("reads each hop's projectile from takeoff through incoming touchdown", () => {
    const plan = prepare();
    assert.equal(plan.hops.length, 2);
    for (const i of [1, 0]) {
      const hop = plan.hops[i]!;
      const touchdown = plan.hops[i + 1]?.stance.start ?? plan.end;
      assert.ok(nclose(touchdown - hop.stance.end, 2 * rise, tolerance));
      // Vertical ballistic motion is independent of sample order and hop index.
      for (const elapsed of [1.4 * rise, 0, rise, rise / 3, 2 * rise]) {
        const time = elapsed === 2 * rise ? touchdown : hop.stance.end + elapsed;
        const sample = plan.at(time);
        const position = {
          ...launch,
          y: launch.y + speed * elapsed - 0.5 * gravity * elapsed * elapsed,
        };
        const velocity = { x: 0, y: speed - gravity * elapsed, z: 0 };
        assert.ok(vclose(sample.transform.position, position, tolerance));
        assert.ok(vclose(sample.velocity, velocity, tolerance));
        assert.ok(sample.acceleration);
        assert.ok(vclose(sample.acceleration, { x: 0, y: -gravity, z: 0 }, tolerance));
        assert.ok(nclose(plan.leg(time), leg, tolerance));
      }
    }
  });

  test("holds the resting leg and frame outside the plan", () => {
    const plan = prepare();
    const rest = { x: 0, y: 0, z: 0 };
    for (const time of [plan.start - 1, plan.end + 1]) {
      const sample = plan.at(time);
      assert.ok(vclose(sample.transform.position, launch, tolerance));
      assert.ok(vclose(sample.velocity, rest, tolerance));
      assert.ok(sample.acceleration);
      assert.ok(vclose(sample.acceleration, rest, tolerance));
      assert.ok(nclose(plan.leg(time), leg, tolerance));
    }
  });
});

function prepare(): Hop.IPlan {
  const built = Hop.prepare({
    mass: 1,
    stiffness: 150,
    leg,
    apex,
    distance: 0,
    count: 2,
    origin,
    direction: { x: 1, y: 0, z: 0 },
  });
  assert.ok(built.success);
  return built.value;
}
