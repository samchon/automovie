import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieWorldSurface } from "@automovie/interface";

import { createSourceOracle } from "./createSourceOracle";

const FLOOR: IAutoMovieWorldSurface = {
  id: "floor",
  polygon: [{ x: -5, z: -5 }, { x: 5, z: -5 }, { x: 5, z: 5 }, { x: -5, z: 5 }],
  height: { kind: "constant", value: 1.5 },
  walkable: true,
};

describe("createSourceOracle", () => {
  test("measures straight-line distance", () => {
    const oracle = createSourceOracle({ world: { surfaces: [] }, populations: {} });
    assert.equal(oracle.distance({ x: 1, y: 2, z: 3 }, { x: 3, y: 5, z: 9 }), 7);
  });

  test("reads the ground under a point, zero off every surface", () => {
    const oracle = createSourceOracle({ world: { surfaces: [FLOOR] }, populations: {} });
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
    const oracle = createSourceOracle({ world: { surfaces }, populations: {} });
    const prepared = reads;
    for (let i = 0; i < 10; ++i) oracle.groundHeight({ x: i - 5, z: 0 });
    assert.equal(reads, prepared);
  });

  test("refuses an unknown population by its own key only", () => {
    const oracle = createSourceOracle({ world: { surfaces: [] }, populations: {} });
    assert.throws(() => oracle.populationSlot("unit"), /Population "unit" is unavailable/);
    // An inherited key is not a population.
    assert.throws(() => oracle.populationSlot("toString"), RangeError);
  });
});
