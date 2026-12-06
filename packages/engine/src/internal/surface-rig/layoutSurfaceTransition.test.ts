import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { layoutSurfaceTransition } from "./layoutSurfaceTransition";

describe("layoutSurfaceTransition", () => {
  type Quad = ReturnType<typeof layoutSurfaceTransition>[number];

  /** Twice the signed shoelace area of a quad in (s, t). */
  function area(q: Quad): number {
    let sum: number = 0;
    for (let k: number = 0; k < 4; ++k) {
      const a = q[k]!;
      const b = q[(k + 1) % 4]!;
      sum += a.s * b.t - b.s * a.t;
    }
    return sum / 2;
  }
  function onGrid(value: number, n: number): boolean {
    return Math.abs(value * n - Math.round(value * n)) <= 1e-12;
  }

  it("tiles the unit square with counter-clockwise quads", () => {
    for (const [start, end, rows] of [
      [4, 4, 2],
      [6, 4, 3],
      [4, 6, 3],
      [8, 4, 1],
      [10, 6, 4],
    ] as const) {
      const quads = layoutSurfaceTransition(start, end, rows);
      assert.ok(quads.every((q) => area(q) > 0), `${start}->${end} orientation`);
      const total: number = quads.reduce((sum, q) => sum + area(q), 0);
      assert.ok(Math.abs(total - 1) <= 1e-12, `${start}->${end} area ${total}`);
    }
  });

  it("counts plain rows, plain items and six quads per two-to-one block", () => {
    // Rows 0 and 2 carry 6 and 4 quads; the middle row has 4 - 1 plain
    // items, one of them a block of six quads.
    assert.equal(layoutSurfaceTransition(6, 4, 3).length, 6 + 4 + 2 + 6);
    assert.equal(layoutSurfaceTransition(4, 4, 2).length, 8);
  });

  it("meets the start resolution below the middle row and the end resolution above it", () => {
    for (const [start, end] of [
      [6, 4],
      [4, 6],
    ] as const)
      for (const q of layoutSurfaceTransition(start, end, 3))
        for (const p of q) {
          if (Math.abs(p.t - 1 / 3) <= 1e-12) assert.ok(onGrid(p.s, start), `${start}->${end} at ${p.s}`);
          if (Math.abs(p.t - 2 / 3) <= 1e-12) assert.ok(onGrid(p.s, end), `${start}->${end} at ${p.s}`);
        }
  });

  it("refuses a zero count, an odd difference and more than a doubling", () => {
    assert.throws(() => layoutSurfaceTransition(0, 4, 2), /must be positive integers, not 0/);
    assert.throws(() => layoutSurfaceTransition(5, 4, 2), /must differ by an even number/);
    assert.throws(() => layoutSurfaceTransition(10, 4, 2), /more than twice 4; chain two bands/);
  });
});
