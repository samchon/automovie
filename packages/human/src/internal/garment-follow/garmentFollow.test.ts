import { nclose } from "@automovie/config";
import type { IAutoMovieGarmentWearer } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { GarmentFollow } from "./GarmentFollow";
import { prepareGarmentFollow } from "./prepareGarmentFollow";

/** Six equal triangles around the origin, outward along `+Z`. */
const hexagon: IAutoMovieGarmentWearer = {
  positions: [0, 0, 0, ...[0, 1, 2, 3, 4, 5].flatMap((i) =>
    [Math.cos(i * Math.PI / 3), Math.sin(i * Math.PI / 3), 0])],
  indices: [0, 1, 2, 3, 4, 5].flatMap((i) => [0, 1 + i, 1 + (i + 1) % 6]),
  joints: {},
};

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
  0.1, 0.05, 0.02, 0.4, 0.1, 0.01, 0.3, -0.45, 0.03, 0.7, 0.3, 0.02, -0.7, 0.1, -0.01,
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

  it("keeps layers over one another together on a bent skin", () => {
    const cone = Array.from(hexagon.positions, (value, i) => i > 2 && i % 3 === 2 ? -0.5 : value);
    // The middle layer stays in the middle, though the faces below turn apart.
    const out = move(cone, follow(hexagon, [0.003, 0.002, 0.004, 0.003, 0.002, 0.01, 0.003, 0.002, 0.016]), 3);
    for (const i of [0, 1, 2]) assert.ok(nclose(out[3 + i]!, (out[i]! + out[6 + i]!) / 2, 1e-12));
    const apart = Math.hypot(...[0, 1, 2].map((i) => out[6 + i]! - out[i]!));
    assert.ok(apart > 0.009 && apart <= 0.012, `${apart}`);
  });

  it("carries cloth across an edge of a bent skin without a step", () => {
    const bent = Array.from(hexagon.positions, (value, i) => i === 3 * 1 + 2 ? 0.6 : value);
    const at = (y: number): Float64Array => move(bent, follow(hexagon, [0.3, y, 0.05]), 1);
    const [above, below] = [at(1e-9), at(-1e-9)];
    for (const i of [0, 1, 2]) assert.ok(nclose(above[i]!, below[i]!, 1e-6));
  });

  it("keeps to its own limb where a cell reaches two", () => {
    // Two walls 10 mm apart that join in a floor 60 mm below, as in an armpit.
    const profile = [[-0.005, 0.06], [-0.005, 0.03], [-0.005, 0], [0.005, 0], [0.005, 0.03], [0.005, 0.06]] as const;
    const wall = (part: number): number[] => profile.flatMap(([x, z], i) =>
      [0, 0.05].flatMap((y) => [i > 2 ? x + part : x, y, z]));
    const pit: IAutoMovieGarmentWearer = {
      positions: wall(0),
      indices: [0, 2, 4, 6, 8].flatMap((i) => [i, i + 2, i + 3, i, i + 3, i + 1]),
      joints: {},
    };
    const out = move(wall(0.3), follow(pit, [-0.004, 0.025, 0.05, 0.004, 0.025, 0.05]), 2);
    assert.ok(nclose(out[0]!, -0.004, 1e-9), `${out[0]}`);
    assert.ok(nclose(out[3]!, 0.304, 1e-9), `${out[3]}`);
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
    // Lift the far corner: a point over the seam lies between both faces.
    const posed = Array.from(split.positions);
    posed[14] = 0.3;
    const z = (wearer: IAutoMovieGarmentWearer): number =>
      move(posed, follow(wearer, [0.5, 0.5, 0]), 1)[2]!;
    assert.ok(z(split) >= 0 && z(split) < 0.3 * 0.022);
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
