import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import type { AutoMovieEngineMotionOrbit } from "../../motion/AutoMovieEngineMotionOrbit";
import { orbitDock } from "./orbitDock";

describe("orbitDock", () => {
  const props: AutoMovieEngineMotionOrbit.IDocking = {
    rate: 0.0011,
    from: { position: { x: 5, y: -30, z: -200 }, velocity: { x: 0, y: 0, z: 0.1 } },
    port: { x: 0, y: 0, z: 0 },
    axis: { x: 0, y: 0, z: -2 },
    corridor: 20,
    contact: 0.05,
    start: 0,
    corridorTime: 600,
    end: 1000,
  };
  const close = (a: IAutoMovieVector3, b: IAutoMovieVector3, tolerance: number): boolean =>
    nclose(a.x, b.x, tolerance) && nclose(a.y, b.y, tolerance) && nclose(a.z, b.z, tolerance);

  test("coasts from the departure into the corridor entry on the CW transfer", () => {
    const result = orbitDock(props);
    assert.ok(result.success);
    const plan = result.value;
    assert.deepEqual(plan.at(0).transform.position, props.from.position);
    assert.ok(close(plan.at(600 - 1e-9).transform.position, { x: 0, y: 0, z: -20 }, 1e-6));
    assert.deepEqual(plan.at(600).transform.position, { x: 0, y: 0, z: -20 });
    assert.deepEqual(plan.instants.map((i) => i.label), ["corridor", "contact"]);
  });

  test("closes along the port axis from rest to the contact speed", () => {
    const result = orbitDock(props);
    assert.ok(result.success);
    const plan = result.value;
    assert.ok(close(plan.at(600 + 1e-9).velocity, { x: 0, y: 0, z: 0 }, 1e-9));
    const contact = plan.at(1000);
    assert.deepEqual(contact.transform.position, props.port);
    assert.ok(close(contact.velocity, { x: 0, y: 0, z: 0.05 }, 1e-15));
    const middle = plan.at(800).transform.position;
    assert.equal(middle.x, 0);
    assert.ok(middle.z < 0 && middle.z > -20);
    assert.deepEqual(plan.at(2000).velocity, { x: 0, y: 0, z: 0 });
  });

  test("refuses inverted times, a short corridor, an unreachable contact speed and a zero axis", () => {
    const cases: [Partial<AutoMovieEngineMotionOrbit.IDocking>, string, string][] = [
      [{ corridorTime: 0 }, "time", "corridorTime"],
      [{ end: 600 }, "time", "end"],
      [{ corridor: 0 }, "corridor", "corridor"],
      [{ contact: 3 * 20 / 400 + 1e-9 }, "corridor", "contact"],
      [{ axis: { x: 0, y: 0, z: 0 } }, "corridor", "axis"],
    ];
    for (const [change, type, axis] of cases) {
      const result = orbitDock({ ...props, ...change });
      assert.ok(!result.success);
      assert.equal(result.type, type);
      assert.equal(result.axis, axis);
    }
  });
});
