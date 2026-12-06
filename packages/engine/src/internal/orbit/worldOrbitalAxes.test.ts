import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { standardOrbitalAxes } from "./standardOrbitalAxes";
import { worldOrbitalAxes } from "./worldOrbitalAxes";

describe("worldOrbitalAxes", () => {
  test("puts the standard pole +Z on world +Y and standard +X on world +Z", () => {
    assert.deepEqual(worldOrbitalAxes(0, 0, 1), { x: 0, y: 1, z: 0 });
    assert.deepEqual(worldOrbitalAxes(1, 0, 0), { x: 0, y: 0, z: 1 });
  });

  test("inverts the standard map", () => {
    const point = { x: -4, y: 0.5, z: 7 };
    const standard = standardOrbitalAxes(point);
    assert.deepEqual(worldOrbitalAxes(standard.x, standard.y, standard.z), point);
  });
});
