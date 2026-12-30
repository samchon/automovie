import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometrySurfaceMarks } from "../../space/AutoMovieGeometrySurfaceMarks";

test("plastic depth follows the prepared clock across release, rewinds and edits", () => {
  const upright = { x: 0, y: 0, z: 0, w: 1 };
  const pose = (y: number) => ({ position: { x: 0, y, z: 0 }, rotation: upright });
  for (const n of [8, 16]) {
    let reads: number = 0;
    const seconds = Array.from({ length: n }, (_, i) => 2 * i);
    const props: AutoMovieGeometrySurfaceMarks.IProps = {
      positions: [0, 0, 0, 0, 0, 0.125, 0.125, 0, 0],
      normals: [0, 1, 0, 0, 1, 0, 0, 1, 0], indices: [0, 1, 2],
      seconds: new Proxy(seconds, {
        get(target, key, receiver) {
          if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
          return Reflect.get(target, key, receiver);
        },
      }),
      presses: [{
        solid: { id: "plate", material: "steel", kind: "box", transform: pose(1),
          halfExtents: { x: 1, y: 1, z: 1 } },
        places: [null, pose(-0.25), null],
      }],
      greatest: 0.5, keeps: 0.25,
    };
    const made = AutoMovieGeometrySurfaceMarks.prepare(props);
    assert.ok(made.success);
    assert.equal(made.value.middles.length, 0);
    assert.deepEqual(made.value.moved, Uint32Array.of(0, 1, 2));
    assert.ok(reads <= n);
    const prepared: number = reads;
    seconds[1] = 3;
    for (const [t, depth] of [[4, 0.0625], [1, 0.125], [0, 0], [3, 0.125], [2, 0.25]] as const) {
      const current = made.value.read(t);
      assert.deepEqual(current, Float32Array.of(depth, depth, depth));
      current.fill(-1);
    }
    assert.equal(reads, prepared);
    const changed = AutoMovieGeometrySurfaceMarks.prepare(props);
    assert.ok(changed.success);
    assert.equal(changed.value.read(3)[0], 0.25);
    assert.ok(reads > prepared);
    seconds[1] = 2;
    assert.deepEqual(AutoMovieGeometrySurfaceMarks.prepare(props).value.read(1), made.value.read(1));
  }
});

test("unpressed triangles retain topology without reading geometry or normals", () => {
  for (const count of [16, 32]) {
    let reads: number = 0;
    const positions = new Proxy(Array.from({ length: count * 9 }, (_, i) => i), {
      get(target, key) {
        if (typeof key === "string" && Number.isInteger(Number(key))) ++reads;
        return Reflect.get(target, key);
      },
    });
    const indices: number[] = Array.from({ length: count * 3 }, (_, i) => i);
    const result = AutoMovieGeometrySurfaceMarks.prepare({
      positions, indices, normals: positions, seconds: [0, 1], greatest: 0.1,
      keeps: 0.5, presses: [],
    });
    assert.ok(result.success);
    assert.deepEqual(result.value.indices, Uint32Array.from(indices));
    assert.equal(result.value.moved.length, 0);
    assert.equal(result.value.middles.length, 0);
    for (const second of [1, 0, 0.5, 1])
      assert.deepEqual(result.value.read(second), new Float32Array(0));
    assert.equal(reads, 0);
    assert.equal(Array.from(positions).length, count * 9);
    assert.equal(reads, count * 9);
  }
});
