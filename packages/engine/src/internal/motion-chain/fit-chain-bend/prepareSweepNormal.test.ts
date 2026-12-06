import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { vclose } from "../../../../../../tooling/test-runner/src/support/numeric/vclose";
import { prepareSweepNormal } from "./prepareSweepNormal";

describe("prepareSweepNormal", () => {
  test("starts at the hinge's part across the reach axis and turns about it", () => {
    const read = prepareSweepNormal({ x: 0, y: 0, z: 1 }, { x: 2, y: 0, z: 5 });
    assert.ok(vclose(read(1, 0), { x: 1, y: 0, z: 0 }, 1e-15));
    // axis x first = z x x = y.
    assert.ok(vclose(read(0, 1), { x: 0, y: 1, z: 0 }, 1e-15));
    const h = Math.SQRT1_2;
    assert.ok(vclose(read(h, h), { x: h, y: h, z: 0 }, 1e-15));
  });

  test("falls back to world-down crossed by the axis for a hinge along it", () => {
    const read = prepareSweepNormal({ x: 1, y: 0, z: 0 }, { x: 3, y: 0, z: 0 });
    // x cross -y = -z.
    assert.ok(vclose(read(1, 0), { x: 0, y: 0, z: -1 }, 1e-15));
  });

  test("falls back to forward when the axis is vertical too", () => {
    const read = prepareSweepNormal({ x: 0, y: 1, z: 0 }, { x: 0, y: 1, z: 0 });
    // y cross z = x.
    assert.ok(vclose(read(1, 0), { x: 1, y: 0, z: 0 }, 1e-15));
  });
});
