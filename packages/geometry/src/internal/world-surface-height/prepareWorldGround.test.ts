import type { IAutoMovieWorldSurface } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryWorld } from "../../space/AutoMovieGeometryWorld";

function tile(x: number, height: number): IAutoMovieWorldSurface {
  return AutoMovieGeometryWorld.terrain({
    id: String(x), walkable: true, height,
    polygon: [{ x, z: 0 }, { x: x + 2, z: 0 }, { x: x + 2, z: 2 }, { x, z: 2 }],
  });
}

test("a ramp whose plane loses its base height reports the unrepresentable field", () => {
  const make = (x: number, baseHeight: number) => AutoMovieGeometryWorld.prepareRamp({
    id: "walk", from: { x, z: 0 }, to: { x: x + 4, z: 0 },
    width: 2, rise: 1, baseHeight, walkable: true,
  });
  const far: number = 2251799813685248;
  const refused = make(far, 3 / 128);
  assert.ok(!refused.success);
  assert.equal(refused.value, null);
  assert.deepEqual(refused.errors.map(({ path }) => path), ["$input.baseHeight"]);
  for (const [x, baseHeight] of [[0, 3 / 128], [far, 1]] as const) {
    const accepted = make(x, baseHeight);
    assert.ok(accepted.success);
    const height = AutoMovieGeometryWorld.prepareSurfaceHeight(accepted.value);
    assert.equal(height({ x, z: 0 }), baseHeight);
    assert.equal(height({ x: x + 4, z: 0 }), baseHeight + 1);
  }
});

test("ground lookups retain original surface identities after an array edit", () => {
  const floor = tile(0, 1);
  const deck = tile(0, 3);
  const surfaces = [floor, deck];
  const retained = AutoMovieGeometryWorld.prepareGroundSurface(surfaces);
  const point = { x: 1, z: 1 };
  surfaces.reverse();
  assert.equal(retained(point), deck);
  assert.equal(retained({ ...point, below: 2 }), floor);
  surfaces.length = 0;
  assert.equal(retained({ x: 3, z: 1 }), null);
  assert.equal(retained(point), deck);
  assert.equal(AutoMovieGeometryWorld.prepareGroundSurface(surfaces)(point), null);
  surfaces.push(floor, deck);
  assert.equal(AutoMovieGeometryWorld.prepareGroundSurface(surfaces)(point), retained(point));
});

test("ground index answers as a scan through all surfaces far from the origin", () => {
  for (const base of [2 ** 40, -(2 ** 40)]) {
    const surfaces = Array.from({ length: 24 }, (_, i) => tile(base + 4 * i, i % 5));
    const index = AutoMovieGeometryWorld.prepareGroundSurfaceIndex(surfaces);
    const alone = surfaces.map((surface) => AutoMovieGeometryWorld.prepareGroundSurfaceIndex([surface]));
    const found = new Set<number>();
    for (let step: number = -8; step <= 200; ++step) {
      const point = { x: base + step / 2, z: 1 };
      let expected: number = -1;
      for (const [i, read] of alone.entries())
        if (read(point) === 0 && (expected < 0 || i % 5 > expected % 5)) expected = i;
      assert.equal(index(point), expected, `${step}`);
      found.add(expected);
    }
    // Every tile is met, and so is the outside.
    assert.equal(found.size, 25);
  }
});

test("ground index prunes distant polygons and resolves height ties by original order", () => {
  for (const n of [24, 48]) {
    const surfaces = Array.from({ length: n }, (_, i) => tile(4 * (i + 1), 2));
    surfaces.unshift(tile(0, 1), tile(-1, 1));
    const index = AutoMovieGeometryWorld.prepareGroundSurfaceIndex(surfaces);
    const height = AutoMovieGeometryWorld.prepareGroundHeight(surfaces);
    const sample = AutoMovieGeometryWorld.prepareGroundSample(surfaces);
    let reads: number = 0;
    const point = {
      get x(): number { ++reads; return 0.5; },
      get z(): number { ++reads; return 1; },
    };
    assert.equal(index(point), 0);
    assert.equal(height(point), 1);
    assert.deepEqual(sample(point), { height: 1, normal: { x: 0, y: 1, z: 0 } });
    assert.ok(reads <= 3 * (2 + 2 * 4) + 2);
    assert.equal(index({ x: 4 * n, z: 1 }), n + 1);
    assert.equal(height({ x: 4 * n + 2 + 1e-11, z: 1 }), 2);
    assert.equal(index({ x: 4 * n + 3, z: 1 }), -1);
    reads = 0;
    for (const surface of surfaces)
      AutoMovieGeometryWorld.prepareGroundSurfaceIndex([surface])(point);
    assert.ok(reads > 3 * (2 + 2 * 4) + 2);
  }
});
