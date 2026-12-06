import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { offsets } from "./offsets";

describe("offsets", () => {
  test("visits each lattice site of the disk once, by distance then x then z", () => {
    const sites = [...offsets(2)];
    const squared = sites.map((o) => o.squared);
    assert.deepEqual(squared, [...squared].sort((a, b) => a - b));
    // Sites 1 <= x^2 + z^2 <= 4 on the integer lattice: 4 + 4 + 4 = 12.
    assert.equal(sites.length, 12);
    assert.equal(new Set(sites.map((o) => `${o.x},${o.z}`)).size, 12);
    assert.deepEqual(sites.slice(0, 4), [
      { x: -1, z: 0, squared: 1 }, { x: 0, z: -1, squared: 1 }, { x: 0, z: 1, squared: 1 }, { x: 1, z: 0, squared: 1 },
    ]);
    for (const o of sites) assert.equal(o.squared, o.x * o.x + o.z * o.z);
  });
  test("visits nothing for no ring", () => {
    assert.deepEqual([...offsets(0)], []);
  });
});
