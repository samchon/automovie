import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieWorldSurface } from "@automovie/interface";

import { prepareReadGroundHeight } from "./prepareReadGroundHeight";

describe("prepareReadGroundHeight", () => {
  test("answers from the height of whoever asks, in any order of the surfaces", () => {
    const square = (id: string, low: number, high: number, value: number): IAutoMovieWorldSurface => ({
      id, walkable: true, height: { kind: "constant", value },
      polygon: [{ x: low, z: low }, { x: high, z: low }, { x: high, z: high }, { x: low, z: high }],
    });
    const floor = square("floor", 0, 2, 0), deck = square("deck", 1, 3, 7);
    for (const surfaces of [[floor, deck], [deck, floor]]) {
      const height = prepareReadGroundHeight(surfaces);
      const overlap = { x: 1.5, z: 1.5 };
      assert.equal(height(overlap), 7);
      assert.equal(height({ ...overlap, below: 1.8 }), 0);
      assert.equal(height({ ...overlap, below: 7 }), 7);
      assert.equal(height({ ...overlap, below: -1 }), null);
      assert.equal(height({ x: 3, z: 3 }), 7);
      assert.equal(height({ x: 3, z: 3, below: 1.8 }), null);
      assert.equal(height({ x: 3, z: 0 }), null);
    }
  });

  test("returns null when no surfaces are supplied", () => {
    assert.equal(prepareReadGroundHeight([])({ x: 0, z: 0 }), null);
  });
});
