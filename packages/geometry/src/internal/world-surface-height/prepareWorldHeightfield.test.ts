import type { IAutoMovieWorldHeightfield } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryWorld } from "../../space/AutoMovieGeometryWorld";

test("both world builders sample each represented knot once before arbitrary reads", () => {
  for (const n of [8, 16]) {
    const base: number = 1 / Number.EPSILON;
    const origin = { x: base, z: -4 };
    const spacing = { x: 1.5, z: 2 };
    let calls: number = 0;
    const input: IAutoMovieWorldHeightfield.IInput = {
      id: "ridge", origin, spacing, columns: n, rows: 2, walkable: true,
      polygon: [{ x: base, z: -4 }, { x: base + 32, z: -4 }, { x: base, z: -2 }],
      height: ({ x, z }) => {
        const index: number = calls++ % (2 * n);
        assert.equal(x, base + (index % n) * 1.5);
        assert.equal(z, index < n ? -4 : -2);
        return (x - base) + 4 * z;
      },
    };
    const built = AutoMovieGeometryWorld.prepareHeightfield(input);
    assert.ok(built.success);
    assert.equal(calls, 2 * n);
    const field = AutoMovieGeometryWorld.heightfield(input);
    assert.deepEqual(field, built.value);
    assert.equal(calls, 4 * n);
    assert.ok(field.height.kind === "heightfield");
    assert.equal(field.height.samples.length, 2 * n);
    const read = AutoMovieGeometryWorld.prepareSurfaceHeight(field);
    for (let i: number = n - 1; i >= 0; --i) {
      const x: number = base + 1.5 * i;
      assert.equal(read({ x, z: -3 }), x - base - 12);
      assert.equal(read({ x, z: -4 }), x - base - 16);
    }
    assert.equal(calls, 4 * n);
    spacing.x = 0.25;
    const bad = AutoMovieGeometryWorld.prepareHeightfield(input);
    assert.ok(!bad.success);
    assert.deepEqual(bad.errors.map(({ path }) => path), ["$input.spacing.x"]);
    assert.equal(calls, 4 * n);
    assert.equal(read({ x: base + 3, z: -3 }), -9);
    spacing.x = 1.5;
    assert.deepEqual(AutoMovieGeometryWorld.prepareHeightfield(input), built);
    assert.equal(calls, 6 * n);
  }
});

test("the sampled axes and source polygon survive edits in the callback", () => {
  const origin = { x: 1, z: 2 };
  const spacing = { x: 1, z: 2 };
  const polygon = [{ x: 1, z: 2 }, { x: 2, z: 2 }, { x: 1, z: 4 }];
  const field = AutoMovieGeometryWorld.heightfield({
    id: "patch", walkable: true, polygon, origin, spacing, rows: 2, columns: 2,
    height: ({ x, z }) => {
      origin.x = 4;
      spacing.z = 1;
      polygon[0]!.x = 5;
      return x + z;
    },
  });
  assert.equal(field.polygon[0]!.x, 1);
  assert.equal(AutoMovieGeometryWorld.prepareSurfaceHeight(field)({ x: 1.5, z: 3 }), 4.5);
});
