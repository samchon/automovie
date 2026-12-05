import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareSweepAndPrune } from "./prepareSweepAndPrune";

/** Every two boxes whose three extents overlap, bounds included. */
function brute(bounds: Float64Array, count: number): string[] {
  const found: string[] = [];
  for (let p: number = 0; p < count; ++p)
    for (let q: number = p + 1; q < count; ++q) {
      let overlap: boolean = true;
      for (let axis: number = 0; axis < 3; ++axis)
        overlap &&=
          bounds[p * 6 + axis]! <= bounds[q * 6 + 3 + axis]! &&
          bounds[q * 6 + axis]! <= bounds[p * 6 + 3 + axis]!;
      if (overlap) found.push(`${p}+${q}`);
    }
  return found;
}

/** The pairs one sweep reports, each with its lesser index first. */
function swept(
  sweep: ReturnType<typeof prepareSweepAndPrune>,
  bounds: Float64Array,
): string[] {
  const found: string[] = [];
  sweep(bounds, (one: number, other: number): void => {
    assert.ok(one < other);
    found.push(`${one}+${other}`);
  });
  return found;
}

/**
 * Box p of frame k: a 0.4 m cube on a 7 × 7 × 3 lattice of 0.5 m pitch,
 * drifting by a permutation that changes with the frame.
 */
function frame(k: number, count: number): Float64Array {
  const bounds: Float64Array = new Float64Array(count * 6);
  for (let p: number = 0; p < count; ++p) {
    const slot: number = (p * 37 + k * 11) % count;
    const at: number[] = [
      0.5 * (slot % 7) + 0.03 * k,
      0.5 * (Math.floor(slot / 7) % 7),
      0.5 * Math.floor(slot / 49) - 0.02 * k,
    ];
    for (let axis: number = 0; axis < 3; ++axis) {
      bounds[p * 6 + axis] = at[axis]!;
      bounds[p * 6 + 3 + axis] = at[axis]! + 0.4 + 0.07 * ((p + k) % 3);
    }
  }
  return bounds;
}

/** A view of `bounds` that counts each element read. */
function counted(bounds: Float64Array, reads: { count: number }): Float64Array {
  return new Proxy(bounds, {
    get(target: Float64Array, key: string | symbol): unknown {
      if (typeof key === "string" && /^\d+$/.test(key)) ++reads.count;
      return Reflect.get(target, key);
    },
  });
}

/** Boxes along one axis, apart from each other, in the given index order. */
function row(count: number, axis: number, reversed: boolean): Float64Array {
  const bounds: Float64Array = new Float64Array(count * 6);
  for (let p: number = 0; p < count; ++p) {
    const at: number = reversed ? count - 1 - p : p;
    bounds[p * 6 + axis] = 2 * at;
    bounds[p * 6 + 3 + axis] = 2 * at + 1;
    for (const other of [0, 1, 2].filter((a: number): boolean => a !== axis))
      bounds[p * 6 + 3 + other] = 1;
  }
  return bounds;
}

describe("prepareSweepAndPrune", () => {
  test("reports exactly the overlapping pairs once each, over forward, reversed and shuffled frames", () => {
    const count: number = 147;
    const sweep = prepareSweepAndPrune(count);
    const frames: number[] = Array.from({ length: 9 }, (_: unknown, k: number): number => k);
    const shuffled: number[] = frames.map((k: number): number => (k * 4) % 9);
    let met: number = 0;
    for (const k of [...frames, ...[...frames].reverse(), ...shuffled]) {
      const bounds: Float64Array = frame(k, count);
      const expected: string[] = brute(bounds, count);
      assert.deepEqual(swept(sweep, bounds).sort(), [...expected].sort(), `frame ${k}`);
      met += expected.length;
    }
    // The frames hold overlapping and apart boxes alike.
    assert.ok(met > 0 && met < 27 * ((count * (count - 1)) / 2));
  });

  test("counts touching extents as overlap and a gap on any axis as apart", () => {
    const sweep = prepareSweepAndPrune(4);
    // Box 1 touches box 0 at x = 1; box 2 touches box 1 only at the corner
    // (2, 1, 1); box 3 lies within box 0's x and z but 1e-12 m above it.
    const bounds: Float64Array = Float64Array.from([
      0, 0, 0, 1, 1, 1,
      1, 0, 0, 2, 1, 1,
      2, 1, 1, 3, 2, 2,
      0.5, 1 + 1e-12, 0.5, 0.6, 3, 0.6,
    ]);
    assert.deepEqual(swept(sweep, bounds).sort(), ["0+1", "1+2"]);
  });

  test("reports nothing for fewer than two boxes", () => {
    assert.deepEqual(swept(prepareSweepAndPrune(0), new Float64Array(0)), []);
    assert.deepEqual(swept(prepareSweepAndPrune(1), Float64Array.from([0, 0, 0, 1, 1, 1])), []);
  });

  test("sweeps the axis of widest spread, keeping x on a tie", () => {
    // Twenty boxes apart along one axis share the other two extents, so a
    // sweep along either of those would visit all 190 pairs.
    for (const axis of [0, 1, 2]) {
      const reads: { count: number } = { count: 0 };
      const sweep = prepareSweepAndPrune(20);
      assert.deepEqual(swept(sweep, row(20, axis, false)), []);
      reads.count = 0;
      assert.deepEqual(swept(sweep, counted(row(20, axis, false), reads)), []);
      // Sorted and apart: 3n scan, 2(n − 1) insertion, n + (n − 1) sweep.
      assert.equal(reads.count, 7 * 20 - 3, `axis ${axis}`);
    }
    // Equal spread on every axis sweeps x: the diagonal boxes overlap no
    // other in x, so each visit stops at its first later box.
    const diagonal: Float64Array = new Float64Array(20 * 6);
    for (let p: number = 0; p < 20; ++p)
      for (let axis: number = 0; axis < 3; ++axis) {
        diagonal[p * 6 + axis] = 2 * p;
        diagonal[p * 6 + 3 + axis] = 2 * p + 1;
      }
    const sweep = prepareSweepAndPrune(20);
    swept(sweep, diagonal);
    const reads: { count: number } = { count: 0 };
    assert.deepEqual(swept(sweep, counted(diagonal, reads)), []);
    assert.equal(reads.count, 7 * 20 - 3);
  });

  test("keeps each axis' order between sweeps, so a still scene sorts without a swap", () => {
    const sweep = prepareSweepAndPrune(64);
    const reversed: Float64Array = row(64, 2, true);
    const first: { count: number } = { count: 0 };
    swept(sweep, counted(reversed, first));
    const second: { count: number } = { count: 0 };
    swept(sweep, counted(reversed, second));
    // The first sweep moves every box past all earlier ones: one read of its
    // own least z and one per box it passes, instead of two to keep it.
    assert.equal(first.count, 7 * 64 - 3 - 63 + (64 * 63) / 2);
    assert.equal(second.count, 7 * 64 - 3);
    // A fresh broad phase starts from index order again.
    const fresh: { count: number } = { count: 0 };
    swept(prepareSweepAndPrune(64), counted(reversed, fresh));
    assert.equal(fresh.count, first.count);
  });
});
