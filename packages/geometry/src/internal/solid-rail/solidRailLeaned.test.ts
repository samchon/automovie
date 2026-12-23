import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { SOLID_RAIL_LEAN } from "./SOLID_RAIL_LEAN";
import { solidRailLeaned } from "./solidRailLeaned";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

const flat: IAutoMovieSolidSurface.IJet = { p: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], uu: [0, 0, 0], uv: [0, 0, 0], vv: [0, 0, 0] };

describe("solidRailLeaned", () => {
  test("leaves a direction square to or along the chart's u axis unchanged", () => {
    const along: [number, number] = [1, 0];
    solidRailLeaned(flat, along, 1);
    assert.deepEqual(along.map((x: number): number => x + 0), [1, 0]);
    const across: [number, number] = [0, 1];
    solidRailLeaned(flat, across, 1);
    assert.deepEqual(across.map((x: number): number => x + 0), [0, 1]);
  });

  test("turns an oblique direction by the lean tangent x y / (x^2 + LEAN^2) and renormalizes it", () => {
    // On the flat chart, d = (c, s), t = n x d = (-s, c), x = c and y = u . t = -s.
    const c: number = Math.cos(0.6);
    const s: number = Math.sin(0.6);
    const share: number = 0.5;
    const lean: number = (share * c * -s) / (c * c + SOLID_RAIL_LEAN * SOLID_RAIL_LEAN);
    const way: [number, number] = [c - lean * s, s + lean * c];
    const length: number = Math.hypot(way[0], way[1]);
    const e: [number, number] = [c, s];
    solidRailLeaned(flat, e, share);
    assert(Math.abs(e[0] - way[0] / length) < 1e-15);
    assert(Math.abs(e[1] - way[1] / length) < 1e-15);
    const kept: [number, number] = [c, s];
    solidRailLeaned(flat, kept, 0);
    assert(Math.abs(kept[0] - c) < 1e-15 && Math.abs(kept[1] - s) < 1e-15);
  });

  test("leaves the direction on a degenerate chart", () => {
    const e: [number, number] = [0.6, 0.8];
    solidRailLeaned({ ...flat, v: [2, 0, 0] }, e, 1);
    assert.deepEqual(e, [0.6, 0.8]);
  });
});
