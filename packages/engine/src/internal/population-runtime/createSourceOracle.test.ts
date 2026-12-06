import type { IAutoMovieWorldSurface } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createSourceOracle } from "./createSourceOracle";

const FLOOR: IAutoMovieWorldSurface = {
  id: "floor",
  polygon: [{ x: -5, z: -5 }, { x: 5, z: -5 }, { x: 5, z: 5 }, { x: -5, z: 5 }],
  height: { kind: "constant", value: 1.5 },
  walkable: true,
};

describe("createSourceOracle", () => {
  test("measures straight-line distance", () => {
    const oracle = createSourceOracle({ world: { surfaces: [] }, formationRuntime: {}, instanceSetRuntime: {} });
    assert.equal(oracle.distance({ x: 1, y: 2, z: 3 }, { x: 3, y: 5, z: 9 }), 7);
  });

  test("reads the ground under a point, zero off every surface", () => {
    const oracle = createSourceOracle({ world: { surfaces: [FLOOR] }, formationRuntime: {}, instanceSetRuntime: {} });
    assert.equal(oracle.groundHeight({ x: 1, z: -2 }), 1.5);
    assert.equal(oracle.groundHeight({ x: 9, z: 0 }), 0);
  });

  test("prepares the ground once, not per query", () => {
    let reads = 0;
    const surfaces = new Proxy([FLOOR], {
      get(target, key, receiver) {
        if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
        return Reflect.get(target, key, receiver);
      },
    });
    const oracle = createSourceOracle({ world: { surfaces }, formationRuntime: {}, instanceSetRuntime: {} });
    const prepared = reads;
    for (let i = 0; i < 10; ++i) oracle.groundHeight({ x: i - 5, z: 0 });
    assert.equal(reads, prepared);
  });

  test("refuses an unknown formation or instance set by its own key only", () => {
    const oracle = createSourceOracle({ world: { surfaces: [] }, formationRuntime: {}, instanceSetRuntime: {} });
    assert.throws(() => oracle.formationSlot("unit", 0), /Formation "unit" is unavailable/);
    assert.throws(() => oracle.instanceSlot("trees"), /Instance set "trees" is unavailable/);
    // An inherited key is not an available runtime.
    assert.throws(() => oracle.formationSlot("toString", 0), RangeError);
  });
});
