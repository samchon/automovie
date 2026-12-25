import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieCompiledPopulation } from "@automovie/interface";

import { instanceAddress } from "./instanceAddress";

describe("instanceAddress", () => {
  test("names a laid slot by its six-digit index and an explicit one by its id", () => {
    const grid = {
      id: "trees",
      count: 3,
      layout: { kind: "grid", rows: 1, columns: 3, spacing: { x: 1, z: 1 } },
    } as IAutoMovieCompiledPopulation;
    assert.equal(instanceAddress(grid, 7), "population:trees:slot:000007");
    const explicit = {
      id: "rocks",
      count: 1,
      layout: {
        kind: "explicit",
        transforms: [
          {
            id: "boulder",
            translation: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          },
        ],
      },
    } as IAutoMovieCompiledPopulation;
    assert.equal(instanceAddress(explicit, 0), "population:rocks:boulder");
    // A slot without a transform falls back to its index.
    assert.equal(instanceAddress(explicit, 1), "population:rocks:slot:000001");
  });
});
