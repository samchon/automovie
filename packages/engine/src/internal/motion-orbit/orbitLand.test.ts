import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import type { AutoMovieEngineMotionOrbit } from "../../motion/AutoMovieEngineMotionOrbit";
import { orbitLand } from "./orbitLand";

describe("orbitLand", () => {
  const props: AutoMovieEngineMotionOrbit.ILanding = {
    from: { position: { x: 30, y: 100, z: -20 }, velocity: { x: -2, y: -10, z: 1 } },
    start: 0,
    pad: { x: 0, y: 0, z: 0 },
    touchdown: 20,
    sink: 1,
    minimum: 0,
    maximum: 40,
    tilt: 60,
    gravity: 1.62,
  };

  test("starts at the departure state and touches down on the pad at the sink speed", () => {
    const result = orbitLand(props);
    assert.ok(result.success);
    const plan = result.value;
    const first = plan.at(0);
    assert.deepEqual(first.transform.position, props.from.position);
    assert.deepEqual(first.velocity, props.from.velocity);
    const last = plan.at(20);
    assert.deepEqual(last.transform.position, props.pad);
    assert.deepEqual(last.velocity, { x: 0, y: -1, z: 0 });
    const before = plan.at(20 - 1e-7);
    assert.ok(nclose(before.transform.position.y, 1e-7, 1e-9));
    assert.deepEqual(plan.thrust(20), { x: 0, y: 1.62, z: 0 });
    assert.deepEqual(plan.thrust(30), { x: 0, y: 0, z: 0 });
  });

  test("differentiates position into velocity between the ends", () => {
    const result = orbitLand(props);
    assert.ok(result.success);
    const h: number = 1e-5;
    const ahead = result.value.at(7 + h).transform.position;
    const behind = result.value.at(7 - h).transform.position;
    const velocity = result.value.at(7).velocity;
    for (const key of ["x", "y", "z"] as const)
      assert.ok(nclose(velocity[key], (ahead[key] - behind[key]) / (2 * h), 1e-6), key);
  });

  test("refuses touchdown order, upward sink, tilt and a start below the pad", () => {
    const cases: [Partial<AutoMovieEngineMotionOrbit.ILanding>, string][] = [
      [{ touchdown: 0 }, "time"],
      [{ sink: -1 }, "ground"],
      [{ tilt: 90 }, "tilt"],
      [{ tilt: 0 }, "tilt"],
      [{ from: { position: { x: 0, y: -1, z: 0 }, velocity: { x: 0, y: 0, z: 0 } } }, "ground"],
      [{ maximum: 1 }, "thrust"],
    ];
    for (const [change, type] of cases) {
      const result = orbitLand({ ...props, ...change });
      assert.ok(!result.success);
      assert.equal(result.type, type);
    }
  });
});
