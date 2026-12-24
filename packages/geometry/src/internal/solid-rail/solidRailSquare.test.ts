import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { solidRailSquare } from "./solidRailSquare";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

const jet = (u: [number, number, number], v: [number, number, number]): IAutoMovieSolidSurface.IJet => ({
  p: [0, 0, 0],
  u,
  v,
  uu: [0, 0, 0],
  uv: [0, 0, 0],
  vv: [0, 0, 0],
});
const stretched: IAutoMovieSolidSurface.IJet = jet([2, 0, 0], [0, 3, 0]);

describe("solidRailSquare", () => {
  test("turns the chart tangent square at unit world speed, signed by the side", () => {
    // Tangent u: the metric-square direction is v; at unit speed 3 |e_v| = 1, so e = (0, 1/3).
    const note: Record<string, number> = {};
    const e = solidRailSquare(stretched, [1, 0], [0, 1, 0], 1, note, "a");
    assert(e !== null);
    assert(Math.abs(e[0]) < 1e-15 && Math.abs(e[1] - 1 / 3) < 1e-15);
    assert(Math.abs(note.aOut! - 1) < 1e-15);
    assert(Math.abs(note.aSpeed! - 1 / 3) < 1e-15);
    const back = solidRailSquare(stretched, [1, 0], [0, 1, 0], -1);
    assert(back !== null && Math.abs(back[1] + 1 / 3) < 1e-15);
    // Pointing against `toward` flips the sign back for side 1.
    const against = solidRailSquare(stretched, [1, 0], [0, -1, 0], 1);
    assert(against !== null && Math.abs(against[1] + 1 / 3) < 1e-15);
  });

  test("refuses a sideways toward, a vanishing tangent and a singular metric", () => {
    assert.equal(solidRailSquare(stretched, [1, 0], [1, 0, 0], 1), null);
    assert.equal(solidRailSquare(stretched, [0, 0], [0, 1, 0], 1), null);
    assert.equal(solidRailSquare(jet([1, 0, 0], [1, 0, 0]), [1, 0], [0, 1, 0], 1), null);
  });
});
