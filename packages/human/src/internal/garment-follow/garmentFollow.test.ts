import { nclose } from "@automovie/config";
import type { IAutoMovieGarmentWearer } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { bindGarmentPoint } from "./bindGarmentPoint";
import type { GarmentFollow } from "./GarmentFollow";
import { prepareGarmentFollow } from "./prepareGarmentFollow";

/** Six equal triangles around the origin, outward along `+Z`. */
const hexagon: IAutoMovieGarmentWearer = {
  positions: [0, 0, 0, ...[0, 1, 2, 3, 4, 5].flatMap((i) =>
    [Math.cos(i * Math.PI / 3), Math.sin(i * Math.PI / 3), 0])],
  indices: [0, 1, 2, 3, 4, 5].flatMap((i) => [0, 1 + i, 1 + (i + 1) % 6]),
  joints: {},
};
const fan = [0, 1, 2, 3, 4, 5].map((i) => [0, 1 + i, 1 + (i + 1) % 6] as const);

function follow(wearer: IAutoMovieGarmentWearer, points: readonly number[]): GarmentFollow {
  const prepared = prepareGarmentFollow(wearer);
  assert.ok(prepared.success, JSON.stringify(prepared));
  const bound = prepared.value(points);
  assert.ok(bound.success, JSON.stringify(bound));
  return bound.value;
}

function move(skin: readonly number[], run: GarmentFollow, count: number): Float64Array {
  const out: Float64Array = new Float64Array(3 * count);
  run(skin, out);
  return out;
}

const points: readonly number[] = [
  0.1, 0.05, 0.02, 0.4, 0.1, 0.01, 0.3, -0.45, 0.03, 0.9, 0.3, 0.02, -0.7, 0.1, -0.01,
];

describe("garment follow", () => {
  it("leaves every point in place on the neutral skin", () => {
    const out = move(Array.from(hexagon.positions), follow(hexagon, points), 5);
    for (const [i, value] of points.entries()) assert.ok(nclose(out[i]!, value, 1e-6));
  });

  it("carries the points through a rigid motion", () => {
    const turn = (p: ArrayLike<number>): number[] => Array.from({ length: p.length / 3 }, (_, i) =>
      [p[3 * i + 2]! + 3, p[3 * i]! - 1, p[3 * i + 1]! + 2]).flat();
    const out = move(turn(hexagon.positions), follow(hexagon, points), 5);
    for (const [i, value] of turn(points).entries()) assert.ok(nclose(out[i]!, value, 1e-6));
  });

  it("stretches along the skin and keeps the distance from it", () => {
    const wide = Array.from(hexagon.positions, (value) => 1.5 * value);
    const out = move(wide, follow(hexagon, points), 5);
    for (const [i, value] of points.entries())
      assert.ok(nclose(out[i]!, i % 3 === 2 ? value : 1.5 * value, 1e-6));
  });

  it("shares a point over a vertex evenly and gives a face's middle to that face", () => {
    const even = bindGarmentPoint(hexagon.positions, [0, 0, 0.01], fan)!;
    assert.equal(even.length, 6);
    for (const { influence, rise, weights } of even) {
      assert.ok(nclose(influence, 1 / 6, 1e-12));
      assert.ok(nclose(rise, 0.01, 1e-15));
      assert.ok(nclose(weights[0], 1, 1e-12));
    }
    const middle = bindGarmentPoint(hexagon.positions, [0.5, Math.sqrt(3) / 6, 0.01], fan)!;
    assert.deepEqual(middle.map(({ rows }) => rows), [[0, 1, 2]]);
    for (const weight of middle[0]!.weights) assert.ok(nclose(weight, 1 / 3, 1e-12));
  });

  it("changes the shares without a step across an edge", () => {
    const share = (y: number): number[] => {
      const bound = bindGarmentPoint(hexagon.positions, [0.3, y, 0.01], fan)!;
      return fan.map((rows) => bound.find((one) => one.rows === rows)?.influence ?? 0);
    };
    const [above, below] = [share(1e-9), share(-1e-9)];
    for (const i of fan.keys()) assert.ok(nclose(above[i]!, below[i]!, 1e-6));
  });

  it("joins the copies of a seam and passes over a refused part", () => {
    const split: IAutoMovieGarmentWearer = {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0],
      indices: [0, 1, 2, 3, 4, 5],
      joints: {},
      physicalVertices: {
        vertices: [null, 0, 1, 0, null, 1],
        sources: [{ domain: "skin", id: 0 }, { domain: "skin", id: 1 }],
      },
    };
    // Lift the far corner: a point over the seam follows both faces.
    const posed = Array.from(split.positions);
    posed[14] = 0.3;
    const z = (wearer: IAutoMovieGarmentWearer): number =>
      move(posed, follow(wearer, [0.5, 0.5, 0]), 1)[2]!;
    assert.ok(nclose(z(split), 0, 1e-9));
    const beside = (wearer: IAutoMovieGarmentWearer): number =>
      move(posed, follow(wearer, [0.6, 0.6, 0]), 1)[2]!;
    assert.ok(beside(split) > 0);
    assert.ok(nclose(beside({ ...split, accepts: (i) => i !== 4 }), 0, 1e-9));
  });

  it("refuses a folded-in third face and a face without area", () => {
    const third = prepareGarmentFollow({
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 1],
      indices: [0, 1, 2, 1, 0, 3, 0, 1, 4],
      joints: {},
    });
    assert.ok(!third.success);
    const flat = prepareGarmentFollow({
      positions: [0, 0, 0, 1, 0, 0, 2, 0, 0], indices: [0, 1, 2], joints: {},
    });
    assert.ok(flat.success);
    assert.ok(!flat.value([0.2, 0, 0.1]).success);
  });
});
