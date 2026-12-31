import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieWorldSurface } from "@automovie/interface";

import { prepareReadGroundHeight } from "./prepareReadGroundHeight";
import { prepareWorldGround } from "./prepareWorldGround";
import { shareWorldSurfaceData } from "./shareWorldSurfaceData";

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

  test("reads one height for each surface over the point, and one normal for the surface that is chosen", () => {
    for (const n of [16, 32]) {
      let heights: number = 0;
      let normals: number = 0;
      const slope = (low: number, originHeight: number): IAutoMovieWorldSurface => ({
        id: `${low}/${originHeight}`, walkable: true, height: { kind: "plane", originHeight, slopeX: 0.5, slopeZ: 0.25 },
        polygon: [{ x: low, z: 0 }, { x: low + 2, z: 0 }, { x: low + 2, z: 2 }, { x: low, z: 2 }],
      });
      const surfaces = [slope(0, 0), slope(0, 1), slope(0, 2), ...Array.from({ length: n }, (_, i) => slope(4 * (i + 1), 0))];
      const share = shareWorldSurfaceData();
      const under = prepareWorldGround(surfaces, (surface, index) => {
        const { rule, ...rest } = share(surface, index);
        return {
          ...rest,
          rule: {
            height: (x, z) => { ++heights; return rule.height(x, z); },
            sample: (x, z, selected) => { ++normals; return rule.sample(x, z, selected); },
          },
        };
      });
      assert.equal(under({ x: 1, z: 1 })!.height, 2.75);
      assert.equal(heights, 3);
      assert.equal(under({ x: 5, z: 1 })!.height, 2.75);
      assert.equal(heights, 4);
      assert.equal(normals, 0);
      const { height, normal } = under.sample({ x: 1, z: 1 })!;
      assert.deepEqual([height, heights, normals], [2.75, 7, 1]);
      // The normal is square to both slopes.
      assert.ok(normal !== null && Math.abs(normal.x + 0.5 * normal.y) < 1e-15 && Math.abs(normal.z + 0.25 * normal.y) < 1e-15);
    }
  });

  test("returns null when no surfaces are supplied", () => {
    assert.equal(prepareReadGroundHeight([])({ x: 0, z: 0 }), null);
  });
});
