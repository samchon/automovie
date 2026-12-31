import type { IAutoMovieRigidTransform, IAutoMovieRigSolid } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometrySurfaceMarks } from "./AutoMovieGeometrySurfaceMarks";

const UPRIGHT = { x: 0, y: 0, z: 0, w: 1 };

/** A floor of 4 m by 4 m with one corner more at the seam between its two triangles. */
const FLOOR = {
  positions: [-2, 0, -2, -2, 0, 2, 2, 0, 2, -2, 0, -2, 2, 0, 2, 2, 0, -2],
  normals: Array.from({ length: 6 }, () => [0, 1, 0]).flat(),
  indices: [0, 1, 2, 3, 4, 5],
};

function at(x: number, y: number): IAutoMovieRigidTransform {
  return { position: { x, y, z: 0 }, rotation: UPRIGHT };
}

/** Read the depth nearest to a place of the floor. */
function depthAt(
  marks: AutoMovieGeometrySurfaceMarks.IPrepared,
  positions: readonly number[],
  second: number,
  x: number,
  z: number,
): number {
  const all: number[] = [...positions];
  for (let i: number = 0; i < marks.middles.length; i += 2)
    for (const axis of [0, 1, 2])
      all.push((all[3 * marks.middles[i]! + axis]! + all[3 * marks.middles[i + 1]! + axis]!) / 2);
  const depths: Float32Array = marks.read(second);
  let [best, away]: [number, number] = [0, Infinity];
  for (let corner: number = 0; 3 * corner < all.length; ++corner) {
    const off: number = Math.hypot(all[3 * corner]! - x, all[3 * corner + 2]! - z);
    if (off >= away) continue;
    away = off;
    best = depths[marks.moved.indexOf(corner)] ?? 0;
  }
  return best;
}

describe("dents in a surface", (): void => {
  test("a sparse press lands at its offset on the full clock", () => {
    const solid: IAutoMovieRigSolid = { kind: "box", id: "press", material: "steel",
      transform: at(0, 0.05), halfExtents: { x: 0.15, y: 0.05, z: 0.05 } };
    const input = { ...FLOOR, seconds: [0, 1, 3, 4], greatest: 0.1, keeps: 0.5 };
    const place = at(0.5, -0.02);
    const sparse = AutoMovieGeometrySurfaceMarks.prepare({ ...input,
      presses: [{ solid, offset: 2, places: [place] }] });
    const dense = AutoMovieGeometrySurfaceMarks.prepare({ ...input,
      presses: [{ solid, places: [null, null, place, null] }] });
    assert.ok(sparse.success && dense.success);
    for (const second of [0, 1, 2, 3, 3.5, 4]) {
      const expected = dense.value.read(second);
      assert.deepEqual(sparse.value.read(second), expected);
    }
  });

  test("a foot leaves the kept share of its depth, and a floor without one comes back", (): void => {
    const foot: IAutoMovieRigSolid = { kind: "box", id: "foot", material: "skin",
      transform: { position: { x: 0, y: 0.05, z: 0 }, rotation: UPRIGHT }, halfExtents: { x: 0.15, y: 0.05, z: 0.05 } };
    for (const [keeps, stays] of [[1, 0.02], [0.5, 0.01], [0, 0]] as const) {
      const made = AutoMovieGeometrySurfaceMarks.prepare({ ...FLOOR, seconds: [0, 1, 2, 3], greatest: 0.1, keeps,
        presses: [{ solid: foot, places: [at(0.5, 0.2), at(0.5, -0.02), at(0.5, 0.2), null] }] });
      assert.ok(made.success);
      const read = (second: number, x: number): number => depthAt(made.value, FLOOR.positions, second, x, 0);
      assert.equal(read(0, 0.5), 0);
      assert.ok(Math.abs(read(1, 0.5) - 0.02) < 1e-6);
      assert.ok(Math.abs(read(3, 0.5) - stays) < 1e-6);
      assert.equal(read(1, 1), 0);
    }
  });

  test("a wheel leaves a track as deep as its lowest line, and nothing in the air", (): void => {
    const wheel: IAutoMovieRigSolid = { kind: "cylinder", id: "wheel", material: "rubber", radius: 0.3, halfLength: 0.1,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 } } };
    const seconds: readonly number[] = Array.from({ length: 41 }, (_, row) => row / 40);
    const made = AutoMovieGeometrySurfaceMarks.prepare({ ...FLOOR, seconds, greatest: 0.2, keeps: 1,
      presses: [{ solid: wheel, places: seconds.map((second) => at(2 * second - 1, 0.27)) }] });
    assert.ok(made.success);
    const depth: number = depthAt(made.value, FLOOR.positions, 1, 0, 0);
    assert.ok(depth > 0.025 && depth <= 0.03 + 1e-6, `${depth}`);
    assert.equal(depthAt(made.value, FLOOR.positions, 0.25, 0.5, 0), 0);
    assert.equal(depthAt(made.value, FLOOR.positions, 1, 0, 0.5), 0);
  });

  test("reuses prepared marks with zero source rereads, clamps to [0, greatest], and preserves edit/undo parity", (): void => {
    const press: IAutoMovieRigSolid = {
      kind: "box",
      id: "stamp",
      material: "steel",
      transform: at(0, 0.05),
      halfExtents: { x: 0.15, y: 0.05, z: 0.05 },
    };
    const run = (y: number) => {
      let posReads: number = 0;
      const countedPos = new Proxy(FLOOR.positions, {
        get(target, key, receiver) {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++posReads;
          return Reflect.get(target, key, receiver);
        },
      });
      const made = AutoMovieGeometrySurfaceMarks.prepare({
        ...FLOOR,
        positions: countedPos,
        seconds: [0, 1, 2],
        greatest: 0.015,
        keeps: 0.5,
        presses: [{ solid: press, places: [at(0.5, 0.2), at(0.5, y), at(0.5, 0.2)] }],
      });
      assert.ok(made.success);
      const readsAfterPrepare: number = posReads;
      assert.ok(readsAfterPrepare > 0);
      const d0 = made.value.read(-1);
      const d1 = made.value.read(1);
      const d2 = made.value.read(5);
      // Repeated read probes never reread input mesh coordinates and clamp to [0, greatest].
      assert.equal(posReads, readsAfterPrepare);
      assert.ok(d1.every((v) => v >= 0 && v <= 0.015 + 1e-6));
      assert.deepEqual(d0, made.value.read(0));
      assert.deepEqual(d2, made.value.read(2));
      return { moved: made.value.moved, d1, d2 };
    };
    const base = run(-0.02);
    const edited = run(-0.005);
    assert.notDeepEqual(edited.d1, base.d1);
    assert.deepEqual(run(-0.02), base);
  });
});
