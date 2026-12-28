import type { IAutoMovieGarmentPattern, IAutoMovieGarmentTopology } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryGarment } from "../index";

describe("AutoMovieGeometryGarment", () => {
  test("measures full thickness in triangle order from the panel and corner plies", (): void => {
    for (const scale of [1 / 1024, 1, 32])
      for (const reverse of [false, true]) {
        const base: number = scale / 2;
        const override: string = reverse ? "reinforcement" : "lining";
        const other: string = reverse ? "right" : "web";
        const pattern: IAutoMovieGarmentPattern = { panels: [{
          id: override, grain: { x: 0, y: 1 }, edges: [],
          fabric: { id: "dense", density: 2, thickness: 2 * scale, warp: 20, weft: 10, shear: 5, bending: 0, damping: 0, friction: 0 },
        }] };
        const panels = [other, other, other, override, override, override];
        const indices = reverse ? [4, 5, 3, 1, 2, 0] : [0, 1, 2, 3, 4, 5];
        const plies = [1, 3, 5, 1, 1, 1];
        const result = AutoMovieGeometryGarment.measureThickness({ panels, indices, plies }, pattern, base);
        plies.fill(7);
        const expected = [3 * base, 2 * scale];
        assert.deepEqual(Array.from(result.faces!), reverse ? expected.reverse() : expected);
        assert.deepEqual(Array.from(result.stacks!), reverse ? [1, 3] : [3, 1]);
        assert.equal(result.maximum, 2 * scale);
        assert.deepEqual(AutoMovieGeometryGarment.measureThickness({ panels, indices }, { panels: [] }, base),
          { base, maximum: base });
        assert.deepEqual(AutoMovieGeometryGarment.measureThickness({ panels, indices: [] }, pattern, base),
          { base, maximum: base });
        const triple = AutoMovieGeometryGarment.measureThickness(
          { panels, indices, plies: panels.map(() => 3) }, { panels: [] }, base,
        );
        assert.deepEqual(Array.from(triple.faces!), [3 * base, 3 * base]);
        assert.equal(triple.maximum, 3 * base);
      }
  });

  test("shares a band across a bent rim and keeps the two local ply means", (): void => {
    const flat = [{ x: 0, y: 0 }, { x: 0, y: -3 }, { x: 4, y: -3 }, { x: 4, y: 0 }];
    const topology: IAutoMovieGarmentTopology = {
      flat, particles: [0, 1, 2, 3], masses: [1, 1, 1, 1], plies: [2, 1, 3, 4],
      indices: [0, 1, 2, 0, 2, 3], panels: flat.map(() => "web"), seams: [],
      rims: [{ particles: [0, 1, 2, 3], names: ["band", "band", "free", "free"] }],
    };
    const pattern: IAutoMovieGarmentPattern = { panels: [{
      id: "web", grain: { x: -1, y: 0 },
      edges: [{ id: "side", points: flat.slice(0, 3), allowance: 0, opening: "band" }],
    }] };
    const read = (depth: number) => AutoMovieGeometryGarment.heldParticles(
      { pattern, holds: [{ opening: "band", depth }] }, topology,
    ).map(({ particle, below }) => ({ particle, below }));
    const band = [0, 1, 2].map((particle) => ({ particle, below: 0 }));
    assert.deepEqual(read(2), band);
    assert.deepEqual(read(3), [...band, { particle: 3, below: 3 }]);
    const result = AutoMovieGeometryGarment.measureThickness(topology, pattern, 1 / 64);
    assert.deepEqual(Array.from(result.faces!), [2 / 64, 3 / 64]);
    assert.equal(result.maximum, 3 / 64);
  });

  test("keeps a representable ply mean and exposes overflow of the finished thickness", (): void => {
    const cut = { panels: ["x", "x", "x"], indices: [0, 1, 2], plies: [1, 1, 1].map(() => Number.MAX_VALUE / 2) };
    const read = (base: number) => AutoMovieGeometryGarment.measureThickness(cut, { panels: [] }, base);
    assert.equal(read(1).maximum, Number.MAX_VALUE / 2);
    assert.equal(read(4).maximum, Infinity);
  });

  test("holds both ends of a named rim and precisely its band on the originating chart", (): void => {
    for (const scale of [1 / 64, 1, 8])
      for (const flip of [false, true]) {
        const point = (x: number, y: number) => flip
          ? { x: -scale * y, y: scale * x }
          : { x: scale * x, y: scale * y };
        const flat = [point(0, 0), point(1, 0), point(0, 1 / 8)];
        const id = flip ? "chart" : "outer";
        const opening = flip ? "join" : "edge";
        const topology: IAutoMovieGarmentTopology = {
          flat: [...flat, ...flat], panels: [id, id, id, "other", "other", "other"],
          particles: [0, 1, 2, 3, 4, 5], indices: [0, 1, 2, 3, 4, 5], masses: flat.concat(flat).map(() => 1),
          seams: [], rims: [{ particles: [1, 2, 0], names: ["free", "free", opening] }],
        };
        const pattern: IAutoMovieGarmentPattern = { panels: [{
          id, grain: point(1, 0),
          edges: [{ id: "run", points: flat.slice(0, 2), allowance: 0, opening }],
        }] };
        const read = (depth?: number) => {
          const hold = { opening, depth, around: "limb" };
          return AutoMovieGeometryGarment.heldParticles({ pattern, holds: [hold] }, topology)
            .map(({ particle, below, hold: by }) => {
              assert.equal(by, hold);
              return { particle, below };
            });
        };
        const rim = [{ particle: 0, below: 0 }, { particle: 1, below: 0 }];
        assert.deepEqual(read(), rim);
        assert.deepEqual(read(scale / 16), rim);
        assert.deepEqual(read(scale / 8), [...rim, { particle: 2, below: scale / 8 }]);
        assert.deepEqual(AutoMovieGeometryGarment.heldParticles({ pattern, holds: [] }, topology), []);
      }
  });
});
