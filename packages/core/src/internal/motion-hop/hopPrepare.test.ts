import { nclose, vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieCoreMotionHop } from "../../motion/trajectory/AutoMovieCoreMotionHop";
import { hopPrepare } from "./hopPrepare";

describe("hopPrepare", () => {
  const gravity: number = 9.80665;
  const apex: number = 0.45;
  const leg: number = 0.6;
  const speed: number = Math.sqrt(2 * gravity * apex);
  const rise: number = speed / gravity;
  const origin = { x: -2, y: 1, z: 5 };
  const launch = { ...origin, y: origin.y + leg };
  const tolerance: number = 1e-12;
  const prepare = (): AutoMovieCoreMotionHop.IPlan => {
    const built = hopPrepare({ mass: 1, stiffness: 150, leg, apex, distance: 0, count: 2, origin, direction: { x: 1, y: 0, z: 0 } });
    assert.ok(built.success);
    return built.value;
  };

  test("reads each hop's projectile from takeoff through incoming touchdown", () => {
    const plan = prepare();
    assert.equal(plan.hops.length, 2);
    for (const i of [1, 0]) {
      const hop = plan.hops[i]!;
      const touchdown: number = plan.hops[i + 1]?.stance.start ?? plan.end;
      assert.ok(nclose(touchdown - hop.stance.end, 2 * rise, tolerance));
      // Vertical ballistic motion is independent of sample order and hop index.
      for (const elapsed of [1.4 * rise, 0, rise, rise / 3, 2 * rise]) {
        const time: number = elapsed === 2 * rise ? touchdown : hop.stance.end + elapsed;
        const sample = plan.at(time);
        assert.ok(vclose(sample.transform.position, { ...launch, y: launch.y + speed * elapsed - 0.5 * gravity * elapsed * elapsed }, tolerance));
        assert.ok(vclose(sample.velocity, { x: 0, y: speed - gravity * elapsed, z: 0 }, tolerance));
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

  test("refuses an unbounded leg at the height check after one terrain read", () => {
    let reads: number = 0;
    const props: AutoMovieCoreMotionHop.IProps = {
      mass: 2,
      stiffness: 20,
      leg: Number.POSITIVE_INFINITY,
      apex: 0.5,
      distance: 0,
      count: 1,
      origin: { x: 2, y: 9, z: 5 },
      direction: { x: 1, y: 0, z: 0 },
      ground: (x: number, z: number): number => {
        ++reads;
        return z - x;
      },
    };
    const refused: ReturnType<typeof hopPrepare> = hopPrepare(props);
    assert.equal(reads, 1);
    assert.ok(!refused.success);
    assert.equal(refused.type, "range");
    assert.equal(refused.axis, "height");
    assert.equal(refused.value, Number.POSITIVE_INFINITY);
  });
});
