import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { kaiserBesselI0 } from "./kaiserBesselI0";

describe("kaiserBesselI0", () => {
  test("matches the Kaiser-window reference values at 4 and 8", () => {
    for (const [x, expected] of [
      [4, 11.30192195213633],
      [8, 427.56411572180485],
    ] as const)
      assert.ok(Math.abs(kaiserBesselI0(x) - expected) <= 1e-12, `I0(${x})`);
  });

  test("matches tabulated I0 values (Abramowitz and Stegun, table 9.8)", () => {
    const table: readonly (readonly [number, number])[] = [
      [0, 1],
      [1, 1.2660658777520082],
      [2, 2.2795853023360673],
      [5, 27.239871823604442],
      [10, 2815.716628466254],
    ];
    for (const [x, expected] of table)
      assert.ok(Math.abs(kaiserBesselI0(x) / expected - 1) <= 1e-14, `I0(${x})`);
  });

  test("is even in its argument", () => {
    assert.equal(kaiserBesselI0(-3.5), kaiserBesselI0(3.5));
  });
});
