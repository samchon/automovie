import type { IAutoMovieWorldSurface } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareReadGroundHeight } from "./prepareReadGroundHeight";

describe("prepareReadGroundHeight", () => {
  test("uses the first containing surface across reordered reads", () => {
    const first: IAutoMovieWorldSurface = {
      id: "first",
      polygon: [
        { x: 0, z: 0 },
        { x: 2, z: 0 },
        { x: 2, z: 2 },
        { x: 0, z: 2 },
      ],
      height: { kind: "constant", value: 0 },
      walkable: true,
    };
    const second: IAutoMovieWorldSurface = {
      id: "second",
      polygon: [
        { x: 1, z: 1 },
        { x: 3, z: 1 },
        { x: 3, z: 3 },
        { x: 1, z: 3 },
      ],
      height: { kind: "constant", value: 7 },
      walkable: true,
    };
    const height = prepareReadGroundHeight([first, second]);
    const overlap = { x: 1.5, z: 1.5 };

    assert.equal(height(overlap), 0);
    assert.equal(height({ x: 3, z: 3 }), 7);
    assert.equal(height({ x: 3, z: 0 }), null);
    assert.equal(height({ x: 2, z: 1 }), 0);
    assert.equal(height(overlap), 0);
    assert.equal(prepareReadGroundHeight([second, first])(overlap), 7);
  });

  test("returns null when no surfaces are supplied", () => {
    assert.equal(prepareReadGroundHeight([])({ x: 0, z: 0 }), null);
  });
});
