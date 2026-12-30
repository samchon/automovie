import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometrySurfaceLayer } from "../../space/AutoMovieGeometrySurfaceLayer";

test("the retained layer integrates to the deposit less each loss with distant faces omitted", () => {
  for (const n of [8, 16]) {
    let reads: number = 0;
    const mesh = Array.from({ length: n }, (_, i) => [
      32 * i, 0, 0, 32 * i, 0, 1, 32 * i + 1, 0, 0,
    ]).flat();
    const positions = new Proxy(mesh, {
      get(target, key, receiver) {
        if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
        return Reflect.get(target, key, receiver);
      },
    });
    const seconds = [0, 2, 4];
    const props = {
      positions, indices: Array.from({ length: 3 * n }, (_, i) => i),
      up: { x: 0, y: 1, z: 0 }, repose: 90, seconds, presses: [], patches: [],
      lays: [{ places: [null, { x: 0, y: 2, z: 0 }], volumes: [0, 0.25], radius: 6 }],
      leaves: [0, 0, 0.125],
    };
    const made = AutoMovieGeometrySurfaceLayer.prepare(props);
    assert.ok(made.success);
    const { value } = made;
    assert.equal(value.laid, 0.25);
    assert.equal(value.taken, 0.125);
    assert.equal(reads, 9 * n);
    assert.deepEqual(value.indices, Uint32Array.of(0, 1, 2));
    const bytes = (layer: AutoMovieGeometrySurfaceLayer.IPrepared): number =>
      layer.positions.byteLength + layer.normals.byteLength + layer.indices.byteLength + layer.read(2).byteLength;
    const one: number = 2 * 9 * 8 + 3 * 4 + 3 * 4;
    assert.equal(bytes(value), one);
    seconds[1] = 3;
    for (const [time, volume] of [[4, 0.125], [0, 0], [3, 0.1875], [1, 0.125], [2, 0.25]] as const) {
      const depths = value.read(time);
      assert.ok(Math.abs((depths[0]! + depths[1]! + depths[2]!) / 6 - volume) < 1e-7);
      depths.fill(-1);
    }
    assert.equal(reads, 9 * n);
    seconds[1] = 2;
    const dense = AutoMovieGeometrySurfaceLayer.prepare({
      ...props, patches: [{ depth: 1, within: null }],
    });
    assert.ok(dense.success);
    assert.equal(bytes(dense.value), n * one);
    assert.deepEqual(value.read(2), AutoMovieGeometrySurfaceLayer.prepare(props).value.read(2));
  }
});

test("a uniform layer on a large triangle keeps the normal, volume and loss fraction", () => {
  for (const width of [1, 1e90]) {
    const area: number = width * width / 2;
    const layer = AutoMovieGeometrySurfaceLayer.prepare({
      positions: [0, 0, 0, 0, 0, width, width, 0, 0], indices: [0, 1, 2],
      up: { x: 0, y: 1, z: 0 }, repose: 45, seconds: [0, 1],
      patches: [{ depth: 0.5, within: null }], lays: [], presses: [], leaves: [0, area / 4],
    });
    assert.ok(layer.success);
    assert.deepEqual(layer.value.normals, Float64Array.of(0, 1, 0, 0, 1, 0, 0, 1, 0));
    assert.ok(Math.abs(layer.value.taken / area - 0.25) <= Number.EPSILON);
    assert.deepEqual(layer.value.read(0.5), Float32Array.of(0.375, 0.375, 0.375));
  }
});
