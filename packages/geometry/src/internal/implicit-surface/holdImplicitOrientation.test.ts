import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { holdImplicitOrientation } from "./holdImplicitOrientation";

describe("holdImplicitOrientation", () => {
  const COLUMNS: number = 41;
  const SIZE: number = 0.01;

  /** A flat strip of squares along x, two rows of vertices. */
  function strip(): { positions: number[]; triangles: Int32Array } {
    const positions: number[] = [];
    const triangles: number[] = [];
    for (let i: number = 0; i < COLUMNS; ++i) {
      positions.push(i * SIZE, 0, 0, i * SIZE, SIZE, 0);
      if (i === 0) continue;
      const a: number = 2 * i - 2;
      triangles.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
    return { positions, triangles: Int32Array.from(triangles) };
  }

  /** Push every vertex by `along(column)` on x and 5 mm down, and return the pushes after the hold. */
  function held(along: (column: number) => number): { x: number[]; z: number[]; areas: number[] } {
    const { positions, triangles } = strip();
    const count: number = positions.length / 3;
    const offsets: Int32Array = Int32Array.from({ length: count }, (_, v: number): number => 3 * v + 3);
    const shifts: number[] = [0, 0, 0];
    for (let v: number = 0; v < count; ++v) shifts.push(along(v >> 1), 0, -0.005);
    holdImplicitOrientation(positions, positions, triangles, offsets, shifts);
    const x = (v: number): number => positions[3 * v]! + shifts[3 * v + 3]!;
    const areas: number[] = [];
    for (let t: number = 0; t < triangles.length; t += 3) {
      const [i, j, k] = [triangles[t]!, triangles[t + 1]!, triangles[t + 2]!];
      areas.push(
        (x(j) - x(i)) * (positions[3 * k + 1]! - positions[3 * i + 1]!) -
        (x(k) - x(i)) * (positions[3 * j + 1]! - positions[3 * i + 1]!),
      );
    }
    return {
      x: Array.from({ length: COLUMNS }, (_, i: number): number => shifts[6 * i + 3]!),
      z: Array.from({ length: COLUMNS }, (_, i: number): number => shifts[6 * i + 5]!),
      areas,
    };
  }

  test("leaves a push that turns no face over", (): void => {
    const { x, z } = held((): number => 0.02);
    assert.ok(x.every((one: number): boolean => one === 0.02));
    assert.ok(z.every((one: number): boolean => one === -0.005));
  });

  test("holds a face that would turn over and leaves the skin away from it", (): void => {
    // The second column passes the third, which stays on x.
    const { z, areas } = held((column: number): number => column === 1 ? 0.015 : 0);
    assert.ok(areas.every((area: number): boolean => area > 0));
    // The push is held as a whole, to less than the way to the third column.
    assert.ok(z[1]! > -0.005 * SIZE / 0.015, `${z[1]}`);
    for (let i: number = 20; i < COLUMNS; ++i) assert.equal(z[i], -0.005);
    // The hold fades: neighbours differ by at most half of the way between them.
    for (let i: number = 1; i < COLUMNS; ++i) assert.ok(Math.abs(z[i]! - z[i - 1]!) <= 0.5 * SIZE);
  });

  test("two presses that meet between two columns are held there alone, and only once a tenth of the way is left", (): void => {
    // Everything up to column 20 goes right and the rest goes left, each by half of the share of a square.
    const push = (share: number, column: number): number => (column <= 20 ? 0.5 : -0.5) * share * SIZE;
    for (const share of [0.7, 0.85, 0.89, 0.92, 0.99, 1.01, 1.5]) {
      const { x, z, areas } = held((column: number): number => push(share, column));
      const width: number = SIZE + x[21]! - x[20]!;
      for (let i: number = 0; i < COLUMNS; ++i) {
        if (share > 0.9 && (i === 20 || i === 21)) continue;
        assert.equal(x[i], push(share, i), `column ${i} at ${share}`);
        assert.equal(z[i], -0.005, `column ${i} at ${share}`);
      }
      assert.ok(areas.every((area: number): boolean => area > 0), `a face turned over at ${share}`);
      // The first hold leaves a tenth of the way, and later rounds may use half of that.
      if (share > 0.9) assert.ok(width >= 0.05 * SIZE && width <= 0.1 * SIZE * (1 + 1e-9), `${width} at ${share}`);
    }
  });

  test("a thin face takes back only what its corners move apart", (): void => {
    // The middle corner stands 0.9 mm beside the long edge and goes 1 mm back.
    const positions: number[] = [0, 0, 0, 0.0042, 0, 0, 0.0026, 0.0009, 0];
    const shifts: number[] = [0, 0, 0, 0, 0, -0.007, 0, 0, -0.007, 0, -0.001, -0.007];
    holdImplicitOrientation(positions, positions, Int32Array.of(0, 1, 2), Int32Array.of(3, 6, 9), shifts);
    for (const o of [5, 8, 11]) assert.ok(Math.abs(shifts[o]! + 0.007) < 1e-12);
    const height: number = 0.0009 + shifts[10]! - (shifts[4]! * 1.6 + shifts[7]! * 2.6) / 4.2;
    assert.ok(height > 0, `the face turned over: ${height}`);
  });

  test("a hold has no break where a face only just keeps its area", (): void => {
    // Both edges shrink by nearly all of their length while the face turns. From a
    // turn of 0.03 on, the shrinking area no longer reaches zero.
    const positions: number[] = [0, 0, 0, 0.01, 0, 0, 0, 0.01, 0];
    let before: number[] | undefined;
    const step: number = 0.0005;
    for (let turn: number = 0; turn <= 0.06; turn += step) {
      const shifts: number[] = [
        0, 0, 0,
        0.001, 0, 0,
        0.001 - 0.0089, 0.01 * turn, 0,
        0.001 - 0.01 * turn, -0.0083, 0,
      ];
      holdImplicitOrientation(positions, positions, Int32Array.of(0, 1, 2), Int32Array.of(3, 6, 9), shifts);
      if (before !== undefined)
        for (let k: number = 0; k < shifts.length; ++k)
          // The asked push moves by `0.01 * step`. A hold only takes back, so it moves no faster.
          assert.ok(Math.abs(shifts[k]! - before[k]!) <= 0.01 * step + 1e-15, `a turn of ${turn}`);
      before = shifts;
    }
  });

  test("a face at the edge of turning over grows its hold from zero", (): void => {
    let before: number = -0.005;
    const step: number = 1e-5;
    for (let push: number = 0.0075; push < 0.0095; push += step) {
      const now: number = held((column: number): number => column === 1 ? push : 0).z[1]!;
      // Held to a fixed way w, the share w / push changes by at most step / push.
      assert.ok(Math.abs(now - before) <= 0.005 * step / push + 1e-15, `a push of ${push}`);
      before = now;
    }
    assert.ok(before > -0.005);
  });

  test("scales disconnected contact patches independently when one turns over", (): void => {
    // Patch A (verts 0..2) inverts violently; Patch B (verts 3..5) sits 10 m
    // away as a disconnected patch with a rigid non-turning shift.
    const positions: number[] = [
      0, 0, 0, 0.01, 0, 0, 0, 0.01, 0,
      10, 0, 0, 10.01, 0, 0, 10, 0.01, 0,
    ];
    const triangles: Int32Array = Int32Array.of(0, 1, 2, 3, 4, 5);
    const offsets: Int32Array = Int32Array.of(3, 6, 9, 12, 15, 18);
    const shifts: number[] = [
      0, 0, 0,
      0.02, 0.02, 0,
      -0.02, 0.02, 0,
      0.02, -0.02, 0,
      0, 0, -0.005,
      0, 0, -0.005,
      0, 0, -0.005,
    ];
    holdImplicitOrientation(positions, positions, triangles, offsets, shifts);
    const x = (v: number): number => positions[3 * v]! + shifts[offsets[v]!]!;
    const y = (v: number): number => positions[3 * v + 1]! + shifts[offsets[v]! + 1]!;
    const areaA: number =
      (x(1) - x(0)) * (y(2) - y(0)) - (x(2) - x(0)) * (y(1) - y(0));
    assert.ok(areaA > 0, `patch A turned over: ${areaA}`);
    // Patch B is disconnected and non-turning, so its displacement stays exact.
    for (const v of [3, 4, 5]) {
      const o: number = offsets[v]!;
      assert.equal(shifts[o], 0);
      assert.equal(shifts[o + 1], 0);
      assert.equal(shifts[o + 2], -0.005);
    }
  });
});
