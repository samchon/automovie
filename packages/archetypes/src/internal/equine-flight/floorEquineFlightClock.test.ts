import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { floorEquineFlightClock } from "./floorEquineFlightClock";

describe("floorEquineFlightClock", (): void => {
  test("keeps a goal's own support plane", (): void => {
    const surface = { point: { x: 1, y: 0.4, z: 2 }, normal: { x: 0, y: 0.8, z: 0.6 } };
    assert.equal(floorEquineFlightClock({ z: 2, surface }), surface);
  });

  test("lays the model floor under the goal, on the median plane without a lateral goal", (): void => {
    assert.deepEqual(floorEquineFlightClock({ x: 0.3, z: -1 }), {
      point: { x: 0.3, y: 0, z: -1 },
      normal: { x: 0, y: 1, z: 0 },
    });
    assert.deepEqual(floorEquineFlightClock({ z: 4 }).point, { x: 0, y: 0, z: 4 });
  });
});
