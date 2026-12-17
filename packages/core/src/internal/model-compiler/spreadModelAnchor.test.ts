import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { spreadModelAnchor } from "./spreadModelAnchor";

function spread(place: IAutoMovieModelAnchor.ISpread): IAutoMovieVector3 {
  return spreadModelAnchor(place, (): IAutoMovieVector3 => ({
    x: 2,
    y: -4,
    z: 8,
  }));
}

describe("spreadModelAnchor", () => {
  it("gives every place an equal ring of the disc", () => {
    const count: number = 12;
    const radius: number = 0.04;
    for (let index: number = 0; index < count; ++index) {
      const { x, y, z } = spread({ index, count, radius });
      assert.equal(y, 0);
      // Half of its own ring and all those before it lie inside its radius.
      assert.ok(
        nclose((x * x + z * z) / (radius * radius), (index + 0.5) / count, 1e-12),
      );
    }
  });

  it("turns from one place to the next by the golden angle", () => {
    const count: number = 9;
    for (let index: number = 1; index < count; ++index) {
      const from = spread({ index: index - 1, count, radius: 1 });
      const to = spread({ index, count, radius: 1 });
      const turn: number = Math.atan2(
        from.x * to.z - from.z * to.x,
        from.x * to.x + from.z * to.z,
      );
      // The constant three.js writes for its Vogel disk.
      assert.ok(nclose(turn, 2.399963229728653, 1e-12));
    }
  });

  it("puts six strings from one edge of a nut to the other", () => {
    const course = {
      type: "line",
      along: "z",
      align: "center",
      length: 0.05,
    } as const;
    [-0.025, -0.015, -0.005, 0.005, 0.015, 0.025].forEach((z, index) => {
      const place = spread({ index, count: 6, course });
      assert.ok(vclose(place, { x: 0, y: 0, z }, 1e-15));
    });
    assert.throws(() => spread({ index: 6, count: 6, course }));
  });

  it("shares the way to another place by each of the three spaces", () => {
    const to: IAutoMovieModelAnchor = { part: null };
    for (const [place, expected] of [
      [{ index: 1, count: 3, to }, { x: 1, y: -2, z: 4 }],
      [{ index: 2, count: 3, to }, { x: 2, y: -4, z: 8 }],
      [{ index: 0, count: 4, to, space: "around" }, { x: 0.25, y: -0.5, z: 1 }],
      [{ index: 0, count: 3, to, space: "evenly" }, { x: 0.5, y: -1, z: 2 }],
      [{ index: 0, count: 1, to, space: "evenly" }, { x: 1, y: -2, z: 4 }],
    ] as const)
      assert.ok(vclose(spread(place), expected, 1e-12));
    assert.throws(() => spread({ index: 0, count: 1, to }), /both ends/);
  });

  it("refuses a place outside the disc's", () => {
    for (const [index, count, radius] of [
      [3, 3, 1],
      [-1, 3, 1],
      [0.5, 3, 1],
      [0, 0, 1],
      [0, 2.5, 1],
      [0, 3, 0],
      [0, 3, Infinity],
    ] as const)
      assert.throws(() => spread({ index, count, radius }));
  });
});
