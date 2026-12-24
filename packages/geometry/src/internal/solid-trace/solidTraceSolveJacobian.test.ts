import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { solidTraceLawOf } from "./solidTraceLawOf";
import { solidTraceSolveJacobian } from "./solidTraceSolveJacobian";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

const plain = (rows: number[][]): number[][] => rows.map((row: number[]): number[] => row.map((x: number): number => x + 0));

describe("solidTraceSolveJacobian", () => {
  test("stacks the two surfaces' tangents against the parameter law's gradient", () => {
    const a: IAutoMovieSolidSurface.IJet = { p: [2, 0, 0], u: [0, 0, 1], v: [0, 2, 0], uu: [0, 0, 0], uv: [0, 0, 0], vv: [-2, 0, 0] };
    const b: IAutoMovieSolidSurface.IJet = { p: [2, 0, 0], u: [1, 0, 0], v: [0, 1, 0], uu: [0, 0, 0], uv: [0, 0, 0], vv: [0, 0, 0] };
    assert.deepEqual(plain(solidTraceSolveJacobian(a, b, solidTraceLawOf({ kind: "phase" })!, 0)), [
      [0, 0, -1, 0],
      [0, 2, 0, -1],
      [1, 0, 0, 0],
      [0, 1, 0, 0],
    ]);
    // The angle law about +Z at t = 0 has gradient m(0) = +Y and no phase term.
    const angle = solidTraceLawOf({ kind: "angle", centre: [0, 0, 0], normal: [0, 0, 1], reference: [1, 0, 0] })!;
    assert.deepEqual(plain(solidTraceSolveJacobian(a, b, angle, 0))[3], [0, 2, 0, 0]);
  });
});
