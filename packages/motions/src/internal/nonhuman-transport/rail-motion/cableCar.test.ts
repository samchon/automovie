import assert from "node:assert/strict";
import { describe, test } from "vitest";


import { RailTripFixture } from "../../test/motions/entity/internal/RailTripFixture";
import { cableCar } from "./cableCar";

describe("cableCar", () => {
  const { RUN, car, near, track } = RailTripFixture;
  /** A 5 m cable rising 3 m over 4 m. */
  const cable = track([
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 3, z: 4 },
  ]);

  test("carries its mount up the incline to the anchor", () => {
    const cabin = cableCar({
      entity: car("cabin"),
      path: cable,
      run: { ...RUN, from: 0, to: 5 },
      mount: { position: { x: 0.5, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    });
    assert.ok(cabin.success);
    assert.deepEqual(cabin.value.instants[1], { name: "arrive", time: cabin.value.end });
    assert.ok(near(cabin.value.pose(0).root.position, { x: 0.5, y: 0, z: 0 }));
    assert.ok(near(cabin.value.pose(cabin.value.end + 1).root.position, { x: 0.5, y: 3, z: 4 }));
  });

  test("refuses a run past the anchor", () => {
    const overrun = cableCar({ entity: car("cabin"), path: cable, run: { ...RUN, from: 0, to: 5.01 } });
    assert.ok(!overrun.success);
    assert.equal(overrun.errors[0]?.axis, "run.to");
    assert.ok(Math.abs((overrun.errors[0]?.feasible?.maximum ?? 0) - 5) <= 1e-9);
  });
});
