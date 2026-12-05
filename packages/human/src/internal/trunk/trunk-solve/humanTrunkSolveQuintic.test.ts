import type { IAutoMovieHumanTrunkSolve } from "@automovie/interface";

import { assert, test } from "../../../../../../test/src/support/unit";
import { humanTrunkSolveQuintic } from "./humanTrunkSolveQuintic";

test("Trunk quintic reproduces a quintic polynomial from its end jets", () => {
  const f = (y: number): number => 1 + 0.2 * y - 0.01 * y ** 3 + 1e-4 * y ** 5;
  const d1 = (y: number): number => 0.2 - 0.03 * y * y + 5e-4 * y ** 4;
  const d2 = (y: number): number => -0.06 * y + 2e-3 * y ** 3;
  const jet = (y: number): IAutoMovieHumanTrunkSolve.IJet => ({
    value: f(y),
    slope: d1(y),
    curvature: d2(y),
  });
  for (const y of [2, 3.5, 5, 7])
    for (const [key, g] of [
      ["value", f],
      ["slope", d1],
      ["curvature", d2],
    ] as const)
      assert.ok(Math.abs(humanTrunkSolveQuintic(jet(2), jet(7), 2, 7, y)[key] - g(y)) < 1e-9);
});

test("Trunk quintic meets each end's jet exactly", () => {
  const a: IAutoMovieHumanTrunkSolve.IJet = { value: 4, slope: -1, curvature: 0.5 };
  const b: IAutoMovieHumanTrunkSolve.IJet = { value: 9, slope: 2, curvature: -3 };
  const start = humanTrunkSolveQuintic(a, b, 10, 14, 10);
  const end = humanTrunkSolveQuintic(a, b, 10, 14, 14);
  for (const key of ["value", "slope", "curvature"] as const) {
    assert.ok(Math.abs(start[key] - a[key]) < 1e-12);
    assert.ok(Math.abs(end[key] - b[key]) < 1e-12);
  }
});
