import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { fitSubdivisionLimit } from "./fitSubdivisionLimit";

describe("fitSubdivisionLimit", () => {
  test("scales an open square's corners by 3 / 2 so their limit lands on the targets", () => {
    // A corner's limit is (previous + 4 corner + next) / 6. The square's two
    // neighbours of a corner cancel, so the limit is 4 / 6 of the control.
    const targets: number[] = [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0];
    const { positions, residual } = fitSubdivisionLimit({
      faces: [[0, 1, 2, 3]],
      targets,
    });
    positions.forEach((value: number, k: number): void =>
      assert.ok(Math.abs(value - 1.5 * targets[k]!) <= 1e-9, `${k}: ${value}`),
    );
    // The tolerance is 1e-10 of the 2 m extent.
    assert.ok(residual <= 2e-10);
  });

  test("refuses non-triple and non-finite targets while admitting an empty cage", () => {
    const faces: number[][] = [[0, 1, 2, 3]];
    assert.throws(
      () =>
        fitSubdivisionLimit({
          faces,
          targets: [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1],
        }),
      /targets must hold x, y, z triples/,
    );
    for (const bad of [NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      const targets: number[] = [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0];
      targets[4] = bad;
      assert.throws(
        () => fitSubdivisionLimit({ faces, targets }),
        /limit target 4 must be finite/,
      );
    }
    assert.deepEqual(fitSubdivisionLimit({ faces: [], targets: [] }), {
      positions: [],
      residual: 0,
    });
  });

  test("keeps pinned controls on their targets", () => {
    const targets: number[] = [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0];
    const { positions, residual } = fitSubdivisionLimit({
      faces: [[0, 1, 2, 3]],
      targets,
      pinned: [true, true, true, true],
    });
    positions.forEach((value: number, k: number): void =>
      assert.ok(Math.abs(value - targets[k]!) <= 1e-12, `${k}: ${value}`),
    );
    assert.equal(residual, 0);
  });

  test("fits sharply creased corners by their authored crease limit", () => {
    const faces: number[][] = [
      [0, 3, 2, 1],
      [4, 5, 6, 7],
      [0, 1, 5, 4],
      [1, 2, 6, 5],
      [2, 3, 7, 6],
      [3, 0, 4, 7],
    ];
    const targets: number[] = Array.from(
      { length: 24 },
      (_: unknown, k: number): number => 2 * ((Math.floor(k / 3) >> (k % 3)) & 1) - 1,
    );
    const seen = new Set<string>();
    const creases: Array<{ from: number; to: number; sharpness: number }> = [];
    for (const face of faces)
      for (let k: number = 0; k < 4; ++k) {
        const a: number = face[k]!;
        const b: number = face[(k + 1) % 4]!;
        const key: string = `${Math.min(a, b)},${Math.max(a, b)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        creases.push({ from: a, to: b, sharpness: Infinity });
      }
    const { positions, residual } = fitSubdivisionLimit({
      faces,
      targets,
      creases,
    });
    positions.forEach((value: number, k: number): void =>
      assert.ok(Math.abs(value - targets[k]!) <= 1e-12, `${k}: ${value}`),
    );
    assert.equal(residual, 0);
  });
});
