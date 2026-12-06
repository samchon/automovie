import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { standardOrbitalAxes } from "./standardOrbitalAxes";
import { worldOrbitalAxes } from "./worldOrbitalAxes";

describe("standardOrbitalAxes", () => {
  test("puts the world pole +Y on standard +Z", () => {
    assert.deepEqual(standardOrbitalAxes({ x: 0, y: 1, z: 0 }), { x: 0, y: 0, z: 1 });
    assert.deepEqual(standardOrbitalAxes({ x: 0, y: 0, z: 1 }), { x: 1, y: 0, z: 0 });
  });

  test("inverts the world map component for component", () => {
    const world = worldOrbitalAxes(1.5, -2, 3.25);
    assert.deepEqual(standardOrbitalAxes(world), { x: 1.5, y: -2, z: 3.25 });
  });
});
