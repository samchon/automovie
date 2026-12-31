import type { IAutoMovieRigSolid, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometrySurfaceLayer } from "./AutoMovieGeometrySurfaceLayer";

const UPRIGHT = { x: 0, y: 0, z: 0, w: 1 };

/** A floor of 2 m by 2 m that faces up. */
const FLOOR = {
  positions: [-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1],
  indices: [0, 1, 2, 0, 2, 3],
  up: { x: 0, y: 1, z: 0 },
};

/** The depth over the corner nearest to a place of the floor, 0 where no matter ever lies. */
function depthAt(
  { positions, read }: AutoMovieGeometrySurfaceLayer.IPrepared,
  second: number,
  { x, y, z }: IAutoMovieVector3,
): number {
  const depths: Float32Array = read(second);
  let [best, away]: [number, number] = [0, 0.1];
  for (let corner: number = 0; 3 * corner < positions.length; ++corner) {
    const off: number = Math.hypot(positions[3 * corner]! - x, positions[3 * corner + 1]! - y, positions[3 * corner + 2]! - z);
    if (off < away) [best, away] = [depths[corner]!, off];
  }
  return best;
}

describe("matter over a surface", (): void => {
  test("reads only the active rows of sparse deposits in declaration order", () => {
    for (const n of [8, 16]) {
      let reads = 0;
      const input = { ...FLOOR, seconds: Array.from({ length: n }, (_, i) => i),
        patches: [], presses: [], repose: 45 };
      const place = { x: 0, y: 1, z: 0 };
      const lays = input.seconds.map((offset) => ({
        offset, radius: 0.5, volumes: [0.001],
        places: new Proxy([place], {
          get(target, key, receiver) {
            if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
            return Reflect.get(target, key, receiver);
          },
        }),
      }));
      const sparse = AutoMovieGeometrySurfaceLayer.prepare({ ...input, lays });
      const dense = AutoMovieGeometrySurfaceLayer.prepare({ ...input,
        lays: lays.map(({ offset, radius }) => ({ radius,
          places: input.seconds.map((i) => i === offset ? place : null),
          volumes: input.seconds.map((i) => i === offset ? 0.001 : 0),
        })) });
      assert.ok(sparse.success && dense.success);
      assert.ok(reads <= 3 * n, `${reads} places for ${n} single-row deposits`);
      for (const second of input.seconds)
        assert.deepEqual(sparse.value.read(second), dense.value.read(second));
    }
  });

  test("keeps what a passing blade leaves under it", (): void => {
    const blade: IAutoMovieRigSolid = { kind: "box", id: "blade", material: "steel",
      transform: { position: { x: 0, y: 0.05, z: 0 }, rotation: UPRIGHT }, halfExtents: { x: 0.1, y: 0.05, z: 0.1 } };
    const made = AutoMovieGeometrySurfaceLayer.prepare({ ...FLOOR, repose: 35, seconds: [0, 1, 2],
      patches: [{ depth: 0.05, within: null }], lays: [],
      presses: [{ solid: blade, places: [null, { position: { x: 0, y: 0.02, z: 0 }, rotation: UPRIGHT }, null] }] });
    assert.ok(made.success);
    const depth = (second: number, x: number): number => depthAt(made.value, second, { x, y: 0, z: 0 });
    assert.ok(Math.abs(depth(0, 0) - 0.05) < 1e-6);
    assert.ok(Math.abs(depth(0.5, 0) - 0.035) < 1e-6);
    assert.ok(Math.abs(depth(2, 0) - 0.02) < 1e-6);
    assert.ok(Math.abs(depth(2, 0.5) - 0.05) < 1e-6);
    assert.ok(made.value.taken > 0.03 * 0.2 * 0.2 * 0.8 && made.value.taken < 0.03 * 0.25 * 0.25, `${made.value.taken}`);
  });

  test("lays down exactly its volume, no steeper than its repose", (): void => {
    const made = AutoMovieGeometrySurfaceLayer.prepare({ ...FLOOR, repose: 45, seconds: [0, 1], patches: [], presses: [],
      lays: [{ places: [null, { x: 0, y: 1, z: 0 }], volumes: [0, 0.01], radius: 0.05 }] });
    assert.ok(made.success);
    const { positions, indices, read, laid } = made.value;
    assert.equal(laid, 0.01);
    assert.ok(read(0).every((depth) => depth === 0));
    const depths: Float32Array = read(1);
    let volume: number = 0;
    for (let first: number = 0; first < indices.length; first += 3) {
      const [a, b, c] = [0, 1, 2].map((side) => indices[first + side]!) as [number, number, number];
      const area: number = Math.abs(
        (positions[3 * b]! - positions[3 * a]!) * (positions[3 * c + 2]! - positions[3 * a + 2]!) -
        (positions[3 * b + 2]! - positions[3 * a + 2]!) * (positions[3 * c]! - positions[3 * a]!)) / 2;
      volume += (area * (depths[a]! + depths[b]! + depths[c]!)) / 3;
    }
    assert.ok(Math.abs(volume - 0.01) < 1e-6, `${volume}`);
    // A cap of this volume with a rim of 45 degrees is cbrt(4 V / PI) wide and half as high.
    const width: number = Math.cbrt(0.04 / Math.PI);
    assert.ok(Math.abs(Math.max(...depths) - width / 2) < 0.1 * width, `${Math.max(...depths)}`);
  });

  test("gets thinner everywhere by what leaves without a solid, and no more than lies there", (): void => {
    const made = AutoMovieGeometrySurfaceLayer.prepare({ ...FLOOR, repose: 35, seconds: [0, 1, 2],
      patches: [{ depth: 0.05, within: null }], lays: [], presses: [], leaves: [0, 0.05, 1] });
    assert.ok(made.success);
    assert.ok(made.value.read(1).every((depth) => Math.abs(depth - 0.0375) < 1e-6));
    assert.ok(made.value.read(2).every((depth) => depth === 0));
    assert.ok(Math.abs(made.value.taken - 0.2) < 1e-9);
  });

  test("lies on a wall only where it sticks", (): void => {
    const wall = { ...FLOOR, up: { x: 1, y: 0, z: 0 }, seconds: [0], patches: [{ depth: 0.01, within: null }], lays: [], presses: [] };
    assert.equal(AutoMovieGeometrySurfaceLayer.prepare({ ...wall, repose: 35 }).value.indices.length, 0);
    assert.equal(AutoMovieGeometrySurfaceLayer.prepare({ ...wall, repose: 180 }).value.indices.length, 6);
  });

  test("reuses prepared rows across read probes with boundary clamping, zero source rereads and edit/undo parity", (): void => {
    const run = (depth: number) => {
      let posReads: number = 0;
      const countedPos = new Proxy(FLOOR.positions, {
        get(target, key, receiver) {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++posReads;
          return Reflect.get(target, key, receiver);
        },
      });
      const made = AutoMovieGeometrySurfaceLayer.prepare({
        ...FLOOR,
        positions: countedPos,
        repose: 45,
        seconds: [1, 2, 3],
        patches: [{ depth, within: null }],
        lays: [],
        presses: [],
        leaves: [0, depth * 0.5, depth],
      });
      assert.ok(made.success);
      const readsAfterPrepare: number = posReads;
      assert.ok(readsAfterPrepare > 0);
      // Clamped before first and after last second, nonnegative throughout, zero source rereads.
      const before = made.value.read(-5);
      const start = made.value.read(1);
      const mid = made.value.read(2);
      const after = made.value.read(10);
      assert.deepEqual(before, start);
      assert.deepEqual(after, made.value.read(3));
      assert.ok(mid.every((v) => v >= 0));
      assert.equal(posReads, readsAfterPrepare);
      return { start, mid, after, taken: made.value.taken };
    };
    const base = run(0.04);
    const edited = run(0.08);
    assert.notDeepEqual(edited, base);
    assert.deepEqual(run(0.04), base);
  });
});
