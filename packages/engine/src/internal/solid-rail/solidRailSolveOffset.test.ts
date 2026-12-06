import type { IAutoMovieSolidSurface } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidRailSolveOffset } from "./solidRailSolveOffset";

/* The unit circle in z = 0 walked by arc length, with chart direction (1, 0). */
const circle = (l: number): IAutoMovieSolidSurface.IJet => ({
  p: [Math.cos(l), Math.sin(l), 0],
  u: [-Math.sin(l), Math.cos(l), 0],
  v: [0, 0, 1],
  uu: [-Math.cos(l), -Math.sin(l), 0],
  uv: [0, 0, 0],
  vv: [0, 0, 0],
});
/* The line x = 2 l. */
const line = (l: number): IAutoMovieSolidSurface.IJet => ({ p: [2 * l, 0, 0], u: [2, 0, 0], v: [0, 1, 0], uu: [0, 0, 0], uv: [0, 0, 0], vv: [0, 0, 0] });

describe("solidRailSolveOffset", () => {
  test("solves the chart distance whose chord reaches the width", () => {
    // A chord w on the unit circle subtends 2 asin(w / 2).
    const l = solidRailSolveOffset(circle, [1, 0], [1, 0, 0], 1, 40, 1e-12);
    assert(l !== null && Math.abs(l - Math.PI / 3) < 1e-12);
    // On the line the chord grows at speed 2.
    const x = solidRailSolveOffset(line, [1, 0], [0, 0, 0], 3, 40, 1e-12);
    assert(x !== null && Math.abs(x - 1.5) < 1e-15);
    // A start guess beyond the answer still converges.
    const late = solidRailSolveOffset(circle, [1, 0], [1, 0, 0], 1, 40, 1e-12, 1.5);
    assert(late !== null && Math.abs(late - Math.PI / 3) < 1e-12);
  });

  test("refuses no width, a lost jet, a receding chord and too few steps", () => {
    assert.equal(solidRailSolveOffset(line, [1, 0], [0, 0, 0], 0, 40, 1e-12), null);
    assert.equal(solidRailSolveOffset((): null => null, [1, 0], [0, 0, 0], 1, 40, 1e-12), null);
    assert.equal(solidRailSolveOffset((l: number) => (l > 1 ? null : line(l)), [1, 0], [0, 0, 0], 3, 40, 1e-12), null);
    // From x = 10 the line first walks toward the origin: the chord shrinks.
    assert.equal(solidRailSolveOffset(line, [1, 0], [10, 0, 0], 1, 40, 1e-12), null);
    assert.equal(solidRailSolveOffset(circle, [1, 0], [1, 0, 0], 1, 0, 1e-12), null);
    // A chart direction square to the walk never lengthens the chord.
    assert.equal(solidRailSolveOffset(line, [0, 1], [0, 0, 0], 1, 40, 1e-12), null);
    assert.equal(solidRailSolveOffset(line, [0, 0], [0, 0, 0], 1, 40, 1e-12), null);
  });
});
