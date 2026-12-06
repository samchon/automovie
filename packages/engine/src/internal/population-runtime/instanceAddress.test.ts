import type { IAutoMovieCompiledInstanceSet } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { instanceAddress } from "./instanceAddress";

describe("instanceAddress", () => {
  test("names a laid slot by its six-digit index and an explicit one by its id", () => {
    const grid = {
      id: "trees",
      count: 3,
      layout: { kind: "grid", rows: 1, columns: 3, spacing: { x: 1, z: 1 } },
    } as IAutoMovieCompiledInstanceSet;
    assert.equal(instanceAddress(grid, 7), "instance:trees:slot:000007");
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
    } as IAutoMovieCompiledInstanceSet;
    assert.equal(instanceAddress(explicit, 0), "instance:rocks:boulder");
    // A slot without a transform falls back to its index.
    assert.equal(instanceAddress(explicit, 1), "instance:rocks:slot:000001");
  });
});
