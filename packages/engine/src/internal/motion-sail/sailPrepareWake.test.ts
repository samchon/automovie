import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { sailPrepareWake } from "./sailPrepareWake";

describe("sailPrepareWake", () => {
  const points = [
    { x: 0, y: 0, z: 3 },
    { x: 1.5, y: 0, z: -2 },
    { x: 4, y: 0, z: -12 },
    { x: 0.3, y: 0, z: -30 },
  ];

  test("stays flat below the wake speed and for an empty hull", () => {
    for (const props of [
      { speed: 0.4, length: 6, height: 0.3 },
      { speed: 3, length: 0, height: 0.3 },
      { speed: 3, length: 6, height: 0 },
    ]) {
      const wake = sailPrepareWake(props);
      for (const point of points) assert.equal(wake(point), 0);
    }
  });

  test("mirrors across the keel line and scales with the crest height", () => {
    const low = sailPrepareWake({ speed: 4, length: 6, height: 0.2 });
    const high = sailPrepareWake({ speed: 4, length: 6, height: 0.6 });
    for (const point of points) {
      assert.equal(low({ ...point, x: -point.x }), low(point));
      assert.ok(nclose(high(point), 3 * low(point), 1e-15));
    }
    assert.ok(points.some((point) => low(point) !== 0));
  });

  test("leaves the water ahead of the bow undisturbed", () => {
    const wake = sailPrepareWake({ speed: 4, length: 6, height: 0.2 });
    assert.ok(Math.abs(wake({ x: 0, y: 0, z: 40 })) < 1e-9);
  });
});
